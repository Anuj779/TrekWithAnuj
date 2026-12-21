"""Draw the local relief maps from numeric terrain grids, and an overview from the state polygon."""
import json,math
from pathlib import Path
import numpy as np
from PIL import Image
import cv2
root=Path(__file__).resolve().parents[1]/'dist/assets/map'
for file in root.glob('*.dem'):
    h=np.fromfile(file,dtype='<i2').reshape(201,201).astype('float32')
    broad='wide' in file.name
    size=900 if broad else 1536
    cell=(34800 if broad else 11600)/size
    surface=cv2.resize(h,(size,size),interpolation=cv2.INTER_CUBIC)
    dy,dx=np.gradient(surface,cell)
    slope=np.hypot(dx,dy)
    shade=(.82-.79*dx-.64*dy)/np.sqrt(1+slope*slope)
    # Broad ridges catch warm light. Deep valleys get a cool cast.
    shade=.54+.53*shade
    for sigma in [5,20,55]:
        blurred=cv2.GaussianBlur(surface,(0,0),sigma)
        shade+=np.clip((surface-blurred)/(sigma*cell),-.45,.45)*.23
    shade=np.clip(shade,.38,1.33)
    tint=np.clip((surface-60)/1380+np.minimum(.23,slope*.25),0,1)
    palette=np.array([[14,53,57],[24,82,75],[45,111,88],[101,139,95],[163,169,106],[212,183,121],[246,223,170]])
    rgb=np.stack([np.interp(tint,np.linspace(0,1,len(channel)),channel) for channel in palette.T],axis=2)
    rgb=rgb*shade[:,:,None]
    rgb[:,:,2]+=np.maximum(0,1-shade)*24
    Image.fromarray(np.clip(rgb,0,255).astype('uint8')).save(file.with_suffix('.webp'),quality=93)
state=next(f for f in json.loads(Path(__file__).with_name('states.geojson').read_text(encoding='utf8'))['features'] if f['properties']['name']=='Maharashtra')
def coord(lon,lat):
    x=((lon+180)/360*128-89)*256
    y=((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*64-55)*256
    return f'{x:.2f},{y:.2f}'
path='M'+' L'.join(coord(*p) for p in state['geometry']['coordinates'][0])+'Z'
(root/'state.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#2e625a"/><path d="M0 30V0H30" fill="none" stroke="#80afa1" stroke-width="2"/></pattern></defs><path d="{path}" fill="url(#grid)" stroke="#ffdc9f" stroke-width="4"/></svg>')