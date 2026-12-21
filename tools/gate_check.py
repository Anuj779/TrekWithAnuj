from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':900,'height':620})
 t.set_default_timeout(14000)
 t.on('response',lambda r:print(r.status,r.url,flush=True) if r.status>=400 else None)
 t.on('pageerror',lambda e:print(e,flush=True))
 t.on('console',lambda m:print(m.text[:350],flush=True) if m.type=='error' else None)
 for f in ['raigad','rajgad','sinhagad']:
  t.goto('http://127.0.0.1:4175/map.html?v=49&view=walk#'+f,wait_until='domcontentloaded')
  t.wait_for_selector('#immersion[open] h2')
  t.wait_for_timeout(600)
  path=Path(__file__).parent/('gate-'+f+'.png')
  t.screenshot(path=path)
  im=Image.open(path);im.thumbnail((510,360));im.save(path)
  print(f,t.inner_text('#immersion h2'),flush=True)
  t.click('#exitWalk')
 b.close()
