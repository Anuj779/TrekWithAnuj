"""Cache the expedition region; destinations elsewhere use the same georeferenced online sources."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import json, math, tarfile
from urllib.request import urlopen
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "dist/assets/map"
BASE = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g"
HEIGHT = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium"

def tile(lat, lon, zoom):
    n = 2 ** zoom
    return int((lon+180)/360*n), int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)

def fetch(job):
    kind,z,x,y=job
    ext="jpg" if kind=="sat" else "png"
    path=OUT/kind/str(z)/str(x)/f"{y}.{ext}"
    if path.exists(): return
    url=f"{BASE}/{z}/{y}/{x}.jpg" if kind=="sat" else f"{HEIGHT}/{z}/{x}/{y}.png"
    data=urlopen(url,timeout=30).read()
    Image.open(BytesIO(data)).verify()
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(data)

def build():
    package=urlopen("https://registry.npmjs.org/maplibre-gl/-/maplibre-gl-5.6.1.tgz",timeout=30).read()
    with tarfile.open(fileobj=BytesIO(package)) as archive:
        for src,dst in [("dist/maplibre-gl.js","maplibre.js"),("dist/maplibre-gl.css","maplibre.css"),("LICENSE.txt","MapLibre-LICENSE.txt")]:
            (OUT/dst).write_bytes(archive.extractfile("package/"+src).read())
    bounds={}
    jobs=[]
    for z in range(8,13):
        x0,y0=tile(18.64,73.13,z)
        x1,y1=tile(17.96,74.08,z)
        bounds[z]=[x0,y0,x1,y1]
        jobs.extend((kind,z,x,y) for kind in ("sat","height") for x in range(x0,x1+1) for y in range(y0,y1+1))
    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(fetch,jobs))
    (OUT/"tile-bounds.json").write_text(json.dumps(bounds),encoding="utf8")
    print("Verified",len(jobs),"regional satellite and elevation tiles.")

if __name__=="__main__": build()
