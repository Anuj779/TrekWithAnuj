"""Project physical surface reflectance from UTM 43N onto the local terrain grid."""
from fort_bands import *
import cv2,math
from PIL import Image
out=directory.parent/'dist/assets/map'
bounds=json.loads((out/'detail-bounds.json').read_text())
def utm(lat,lon):
    # WGS84 transverse Mercator series, central meridian of zone 43.
    e=.00669437999014
    ep=e/(1-e)
    n=6378137/np.sqrt(1-e*np.sin(lat)**2)
    t=np.tan(lat)**2
    c=ep*np.cos(lat)**2
    a=(lon-np.radians(75))*np.cos(lat)
    m=6378137*((1-e/4-3*e**2/64-5*e**3/256)*lat-(3*e/8+3*e**2/32+45*e**3/1024)*np.sin(2*lat)+(15*e**2/256+45*e**3/1024)*np.sin(4*lat)-35*e**3/3072*np.sin(6*lat))
    east=500000+.9996*n*(a+(1-t+c)*a**3/6+(5-18*t+t*t+72*c-58*ep)*a**5/120)
    north=.9996*(m+n*np.tan(lat)*(a*a/2+(5-t+9*c+4*c*c)*a**4/24+(61-58*t+t*t+600*c-330*ep)*a**6/720))
    return ((east-300000)/10-1024-.5).astype('float32'),((2100000-north)/10-4096-.5).astype('float32')
def grid(corners,size,factor):
    west,north=corners[0];east,south=corners[2]
    top,bottom=np.arcsinh(np.tan(np.radians([north,south])))
    axis=((np.arange(size)+.5)/size-.5)*factor
    return utm(np.arctan(np.sinh((top+bottom)/2+(bottom-top)*axis[:,None])),np.radians((west+east)/2+(east-west)*axis[None,:]))
def colour(arr):
    # Common band exposure keeps ratios of measured reflectances.
    # Element 84 applied the BOA offset to this collection before publication.
    offset=0 if scene['properties']['earthsearch:boa_offset_applied'] else -.1
    arr=np.maximum(arr*.0001+offset,0)
    y=arr@np.array([.2126,.7152,.0722],dtype=np.float32)
    print('reflectance',np.percentile(y,[0,2,50,98,100]),flush=True)
    exposure=(y/(y+.135))**.83
    local=cv2.GaussianBlur(exposure,(0,0),9)
    exposure=np.clip(exposure+(exposure-local)*.32,0,1)
    # Attenuate colour casts from atmospheric correction on shaded escarpments.
    saturation=.82*np.clip(y/.045,.32,1.)
    rgb=exposure[:,:,None]*(1+saturation[:,:,None]*(arr/np.maximum(.005,y[:,:,None])-1))
    rgb+=(rgb-cv2.GaussianBlur(rgb,(0,0),1.1))*.28
    return np.clip(rgb*255,0,255).astype('uint8')
if __name__=='__main__':

    for name,box in bounds.items():
        for factor,size,suffix in [(1,1200,''),(3,1536,'-wide')]:
            x,y=grid(box,size,factor)
            assert x.min()>0 and y.min()>0 and x.max()<8190 and y.max()<6142,(x.min(),y.min(),x.max(),y.max())
            start=int((y.min()-2)//1024)
            stop=int((y.max()+2)//1024)+1
            if not all((cache/f'{b}-{n+4}.npy').exists() for b in bands for n in range(start,stop)):continue
            y-=start*1024
            channels=[]
            for b in bands:
                raw=cv2.remap(np.concatenate([np.load(cache/f'{b}-{n+4}.npy',mmap_mode='r') for n in range(start,stop)]),x,y,cv2.INTER_CUBIC)
                assert np.mean(raw==0)<.01
                channels.append(raw)
            rgb=colour(np.stack(channels,axis=2).astype('float32'))
            Image.fromarray(rgb).save(out/(name+suffix+'-natural.webp'),quality=95,method=5)
            print(name,suffix,flush=True)