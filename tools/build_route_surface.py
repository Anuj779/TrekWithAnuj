"""Resample the public N18 E073 Copernicus GLO-30 DSM to the local tile bounds."""
from pathlib import Path
import sys, json
root=Path(__file__).parent
sys.path.insert(0,str(root/'geo_packages'))
import rasterio
import numpy as np
from scipy.ndimage import map_coordinates
out=root.parent/'dist/assets/map'
with rasterio.open(root/'N18E073.tif') as tile:
    terrain=tile.read(1)
    assert terrain.shape==(3600,3600) and np.isfinite(terrain).all()
    for name,box in json.loads((out/'detail-bounds.json').read_text()).items():
        west,north=box[0]
        east,south=box[2]
        mer=lambda lat:np.arcsinh(np.tan(np.radians(lat)))
        lon=np.linspace(west,east,401)
        lat=np.degrees(np.arctan(np.sinh(np.linspace(mer(north),mer(south),401))))
        x,y=np.meshgrid((lon-73)*3600,(19-lat)*3600)
        h=map_coordinates(terrain,[y,x],order=3)
        assert h.min()>0 and h.max()<2000
        print(name,h.min(),h.max())
        np.rint(h*10).astype('<i2').tofile(out/(name+'-route.dem'))
