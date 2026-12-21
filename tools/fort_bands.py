"""Read only regional science measurements from a Sentinel-2 Level-2A COG."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import io,json,zlib,time
import numpy as np, requests,tifffile
directory=Path(__file__).resolve().parent
scene=next(i for i in json.loads((directory/'scenes.json').read_text())['features'] if i['id']=='S2B_43QCA_20251109_0_L2A')
cache=directory/'observations'/scene['id']
cache.mkdir(exist_ok=True,parents=True)
def part(band,a,b):
    for attempt in range(4):
        try:
            r=requests.get(scene['assets'][band]['href'],headers={'Range':f'bytes={a}-{b}'},timeout=50)
            r.raise_for_status()
            if len(r.content)!=b-a+1:raise ValueError((a,b,len(r.content)))
            return r.content
        except Exception:
            if attempt==3:raise
            time.sleep(2)
def header(band):
    t=tifffile.TiffFile(io.BytesIO(part(band,0,65535)))
    page=t.pages[0]
    assert page.tilewidth==1024 and page.predictor==2 and page.compression==8
    return page.dataoffsets,page.databytecounts
def row(job):
    band,y=job
    path=cache/f'{band}-{y}.npy'
    if path.exists():return
    offsets,counts=meta[band]
    start,end=y*11+1,y*11+8
    a,b=offsets[start],offsets[end]+counts[end]-1
    block=part(band,a,b)
    chunks=[]
    for i in range(start,end+1):
        pos=offsets[i]-a
        raw=zlib.decompress(block[pos:pos+counts[i]])
        chunks.append(np.frombuffer(raw,dtype='<u2').reshape(1024,1024).cumsum(axis=1,dtype=np.uint16))
    np.save(path,np.concatenate(chunks,axis=1))
    print(band,y,len(block),flush=True)
bands=['red','green','blue']
if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=6) as pool:
        meta=dict(zip(bands,pool.map(header,bands)))
        list(pool.map(row,[(b,y) for y in [7,8,6,5,9,4] for b in bands]))