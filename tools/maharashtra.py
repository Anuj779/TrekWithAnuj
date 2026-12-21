from build_satellite import *
import numpy as np
from PIL import ImageDraw
def project(p,z):
    lon,lat=p
    return ((lon+180)/360*2**z,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z)
def mosaic(kind,z,a,b,c,d):
    img=Image.new('RGB',((c-a+1)*256,(d-b+1)*256))
    def read(xy):
        x,y=xy
        for trial in range(3):
            try:
                fetch((kind,z,x,y))
                break
            except Exception:
                if trial==2:raise
        return x,y,Image.open(OUT/kind/str(z)/str(x)/(str(y)+('.png' if kind=='height' else '.jpg'))).convert('RGB')
    with ThreadPoolExecutor(max_workers=6) as pool:
        for x,y,t in pool.map(read,[(x,y) for x in range(a,c+1) for y in range(b,d+1)]):
            img.paste(t,((x-a)*256,(y-b)*256))
    return img
def terrain(name,z,x,y,right,bottom):
    a,b,c,d=math.floor(x),math.floor(y),math.ceil(right)-1,math.ceil(bottom)-1
    src=np.asarray(mosaic('height',z,a,b,c,d),dtype=np.float32)
    data=Image.fromarray(src[:,:,0]*256+src[:,:,1]-32768)
    crop=(round((x-a)*256),round((y-b)*256),round((right-a)*256),round((bottom-b)*256))
    h=data.crop(crop).resize((201,201),Image.Resampling.BILINEAR)
    (OUT/(name+'.dem')).write_bytes(np.asarray(h,dtype='<i2').tobytes())
for name,corners in json.loads((OUT/'detail-bounds.json').read_text()).items():
    terrain(name,12,*project(corners[0],12),*project(corners[2],12))
ring=next(f['geometry']['coordinates'][0] for f in json.loads(Path(__file__).with_name('states.geojson').read_text(encoding='utf8'))['features'] if f['properties']['name']=='Maharashtra')
z=7
pts=[project(p,z) for p in ring]
a,b=map(math.floor,map(min,zip(*pts)))
c,d=map(math.floor,map(max,zip(*pts)))
print(a,b,c,d,flush=True)
img=mosaic('sat',z,a,b,c,d)
mask=Image.new('L',img.size)
ImageDraw.Draw(mask).polygon([((x-a)*256,(y-b)*256) for x,y in pts],255)
img.putalpha(mask)
img.save(OUT/'maharashtra.webp',quality=90)
(OUT/'state.json').write_text(json.dumps([a,b,c+1,d+1,z]))
