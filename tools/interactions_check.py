from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
with sync_playwright() as p:
 b=p.chromium.launch(channel="chrome",args=['--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':1366,'height':800})
 t.set_default_timeout(7000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 base='http://127.0.0.1:4175/'
 def snap(name):
  t.wait_for_timeout(520)
  path=Path(__file__).parent/(name+'.png')
  t.screenshot(path=path,full_page=name.startswith('budget'))
  im=Image.open(path);im.thumbnail((740,1050));im.save(path)
 t.goto(base+'atlas.html?v=48')
 t.locator('.fort-choice').nth(2).hover()
 snap('hoverFort')
 assert not t.locator('.fort-choice').nth(2).locator('small').first.is_visible()
 assert t.locator('.fort-extra').nth(2).evaluate('el=>getComputedStyle(el).opacity')=='1'
 t.hover('.plot input',position={'x':30,'y':30})
 assert int(t.input_value('.plot input'))<10
 t.focus('.plot input')
 t.keyboard.press('End')
 assert t.input_value('.plot input')=='32'
 t.click('#routeLink')
 t.wait_for_selector('#playback')
 t.click('#approach')
 t.hover('#plus')
 snap('hoverTool')
 t.wait_for_selector('#features [data-label]')
 points=t.locator('#features [data-label]').evaluate_all("els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})")
 for x,y in points:
  t.mouse.move(x,y)
  if t.is_visible('#hoverName'):break
 assert t.is_visible('#hoverName')
 snap('hoverMap')
 t.click('#planTrek')
 t.wait_for_selector('#each')
 t.hover('[value=car]')
 snap('budgetPreview')
 before=t.inner_text('[value=car]+span small')
 t.check('[value=car]')
 assert before==t.inner_text('#each')
 for w in [320,375,820,1024,1440]:
  t.set_viewport_size({'width':w,'height':800})
  assert t.evaluate('document.documentElement.scrollWidth')==w
  if w==375:snap('budgetPhone')
 assert not errors,errors
 print('PASS: Fort info, chart hover, keyboard, route, tooltips, landmarks, budget comparison and widths')
 b.close()
