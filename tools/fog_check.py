from playwright.sync_api import sync_playwright
from PIL import Image
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 for w,h in [(1366,800),(390,844)]:
  t=b.new_page(viewport={'width':w,'height':h})
  t.goto('http://127.0.0.1:4175/?v=47')
  t.wait_for_timeout(800)
  def step(y):
   t.evaluate("y=>window.scrollTo({top:y,behavior:'instant'})",y)
   t.wait_for_timeout(240)
   return t.evaluate("Array.from(document.querySelectorAll('.ridge-mist i'),i=>getComputedStyle(i).translate)")
  states=[]
  for y in [0,140,255]:
   states.append(step(y))
   path=Path(__file__).parent/('fog'+str(w)+'-'+str(y)+'.png')
   t.screenshot(path=path)
   im=Image.open(path);im.thumbnail((700,525));im.save(path)
  print(states,flush=True)
  assert all(a!=b for a,b in zip(states[0],states[-1]))
  assert step(0)==states[0]
  t.emulate_media(reduced_motion='reduce')
  assert step(120)==['none']*3
  t.close()
 b.close()
