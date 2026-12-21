from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import os
os.chdir(Path(__file__).resolve().parents[1])
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 for page in ['atlas']:
  for w,h in [(1366,800),(375,812),(820,900),(320,650)]:
   t=b.new_page(viewport={'width':w,'height':h})
   t.on('pageerror',lambda e: print(e))
   t.goto('http://127.0.0.1:4175/'+page+'.html',timeout=15000)
   if t.locator('#skipRidge').is_visible(): t.locator('#skipRidge').click()
   t.wait_for_timeout(1300)
   print(page,w,t.evaluate('document.body.scrollWidth'),flush=True)
   name='tools/'+page+str(w)+'.png'
   t.screenshot(path=name,full_page=page in ['atlas','planner'])
   im=Image.open(name)
   im.thumbnail((680,1300) if w>500 else (260,1500))
   im.save(name)
   for i in [1,2,0]:
    t.locator(".fort-choice").nth(i).click()
    assert t.locator("#perimeter").get_attribute("d")
    assert t.inner_text("#readoutName")==t.locator(".fort-choice strong").nth(i).inner_text()
    assert t.locator("#planFort").get_attribute("href").split("#")[1]==t.url.split("#")[1]
   t.fill("#search","abc")
   assert t.locator("#empty").is_visible()
   t.fill("#search","raj")
   t.press("#search","Enter")
   t.click("#log")
   assert t.input_value("#visit select")=="rajgad"
   assert not t.locator("#photoSlot,input[type=file]").count()
   assert not t.locator("#exhibit").is_visible()
   t.fill("#visit textarea","Test visit")
   t.click("#visit .primary")
   t.wait_for_selector(".journal .jump")
   assert not t.locator(".journal .open").is_visible()
   t.close()
 b.close()

