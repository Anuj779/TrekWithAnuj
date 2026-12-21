from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import os
os.chdir(Path(__file__).resolve().parents[1])
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 for page in ['budget','index']:
  for w,h in [(1366,800),(390,844)]:
   t=b.new_page(viewport={'width':w,'height':h})
   t.on('pageerror',lambda e: print(e))
   t.goto('http://127.0.0.1:4175/'+page+'.html',timeout=15000)
   if t.locator('#skipRidge').is_visible(): t.locator('#skipRidge').click()
   t.wait_for_timeout(1300)
   print(page,w,t.evaluate('document.body.scrollWidth'),flush=True)
   name='tools/'+page+str(w)+'.png'
   t.screenshot(path=name,full_page=page!='map')
   im=Image.open(name)
   im.thumbnail((680,1300) if w>500 else (260,1500))
   im.save(name)
   t.close()
 b.close()

