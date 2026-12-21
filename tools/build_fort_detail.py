"""Prepare georeferenced Sentinel-2 close-ups around the mapped forts."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import json, math
from PIL import Image
from build_satellite import BASE, OUT, tile
from urllib.request import urlopen

def fetch(idx):
    x,y=idx
    data=urlopen(f"{BASE}/14/{y}/{x}.jpg",timeout=30).read()
    return x,y,Image.open(BytesIO(data)).convert("RGB")
def corner(x,y):
    return [x/16384*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/16384))))]
def build():
    regions={}
    for name,lat,lon in [('raigad',18.236111,73.444444),('rajgad',18.246111,73.6825),('sinhagad',18.365664,73.755269)]:
        x,y=tile(lat,lon,14)
        west,north=x-2,y-2
        mosaic=Image.new("RGB",(1280,1280))
        with ThreadPoolExecutor(max_workers=5) as pool:
            for tx,ty,image in pool.map(fetch,[(a,b) for a in range(west,west+5) for b in range(north,north+5)]):
                mosaic.paste(image,((tx-west)*256,(ty-north)*256))
        mosaic.save(OUT/f"{name}-sat.webp",quality=92)
        regions[name]=[corner(west,north),corner(west+5,north),corner(west+5,north+5),corner(west,north+5)]
    (OUT/'detail-bounds.json').write_text(json.dumps(regions))
if __name__=='__main__':build()
