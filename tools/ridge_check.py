from playwright.sync_api import sync_playwright
from PIL import Image
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 for w,h in [(1366,800),(390,844),(844,390)]:
  t=b.new_page(viewport={'width':w,'height':h})
  t.goto('http://127.0.0.1:4175/?v=46')
  t.wait_for_timeout(800)
  def step(y):
   t.evaluate("y=>window.scrollTo({top:y,behavior:'instant'})",y)
   t.wait_for_timeout(180)
   return t.evaluate("getComputedStyle(document.querySelector('.invitation'),'::before').scale")
  start=step(0)
  mid=step(240)
  path=Path(__file__).parent/('scroll'+str(w)+'.png')
  t.screenshot(path=path)
  im=Image.open(path);im.thumbnail((760,560));im.save(path)
  high=step(370)
  end=step(0)
  print(w,start,mid,high,end,flush=True)
  assert start==end and float(high)>float(mid)>1.09
  t.emulate_media(reduced_motion='reduce')
  assert step(240)=='none'
  t.close()
 b.close()
