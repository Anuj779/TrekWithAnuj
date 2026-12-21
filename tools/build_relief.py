"""Rebuild the offline geographic relief and pinned Leaflet assets."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
import math
import tarfile
import time
import numpy as np
from PIL import Image

DEST = Path(__file__).resolve().parents[1] / "dist/assets/map"
DEST.mkdir(parents=True, exist_ok=True)
SOUTH, WEST, NORTH, EAST = 18.06, 73.23, 18.53, 73.98
ZOOM = 12

def retrieve(url):
    for attempt in range(3):
        try:
            with urlopen(url, timeout=25) as response:
                return response.read(), response.headers
        except OSError:
            if attempt == 2:
                raise
            time.sleep(1)

def vendor_leaflet():
    data, _ = retrieve("https://registry.npmjs.org/leaflet/-/leaflet-1.9.4.tgz")
    with tarfile.open(fileobj=BytesIO(data)) as package:
        for name in ["leaflet.js", "leaflet.css", "images/layers.png", "images/layers-2x.png", "images/marker-icon.png", "images/marker-icon-2x.png", "images/marker-shadow.png", "Leaflet-LICENSE.txt"]:
            src = "package/LICENSE" if name.endswith(".txt") else "package/dist/" + name
            path = DEST / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(package.extractfile(src).read())

def world_pixel(lat, lon):
    size = 256 * 2**ZOOM
    return (lon+180)/360*size, (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*size

def fetch_tile(indices):
    x, y = indices
    raw, headers = retrieve(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png")
    code = np.asarray(Image.open(BytesIO(raw)).convert("RGB"), dtype=np.float32)
    altitude = code[:,:,0]*256 + code[:,:,1] + code[:,:,2]/256 - 32768
    return x, y, altitude, headers.get("x-amz-meta-x-imagery-sources", "")

def render_relief():
    west, north = world_pixel(NORTH, WEST)
    east, south = world_pixel(SOUTH, EAST)
    x0, y0, x1, y1 = (math.floor(value/256) for value in (west,north,east,south))
    height = np.zeros(((y1-y0+1)*256,(x1-x0+1)*256), dtype=np.float32)
    indices = [(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
    sources = set()
    with ThreadPoolExecutor(max_workers=8) as pool:
        lib = pool.submit(vendor_leaflet)
        for x,y,tile,source in pool.map(fetch_tile,indices):
            row, col = (y-y0)*256, (x-x0)*256
            height[row:row+256,col:col+256] = tile
            sources.update(source.split(", "))
        lib.result()
    height = height[round(north-y0*256):round(south-y0*256),round(west-x0*256):round(east-x0*256)]
    dy, dx = np.gradient(height, 36.3)
    normal = np.sqrt(1 + dx*dx + dy*dy)
    light = (.73*dx + .60*dy + .54)/normal
    shade = np.clip(.90 + .28*(light-.52), .68, 1.15)
    stops = [0,190,450,820,1100,1550]
    palette = np.array([[161,179,170],[173,192,177],[189,205,185],[208,214,193],[223,224,205],[238,236,218]])
    rgb = np.stack([np.interp(height,stops,c) for c in palette.T], -1)
    distance = np.abs((height/100+.5)%1-.5)*100
    contour = np.clip(1-distance/np.maximum(3,np.hypot(dx,dy)*40),0,1)
    rgb *= shade[...,None]*(1-.095*contour[...,None])
    Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(DEST/"relief.webp",quality=87,method=6)
    print("Map dimensions", height.shape, "range", height.min(), height.max(), "sources", sorted(sources))

if __name__ == "__main__":
    render_relief()
