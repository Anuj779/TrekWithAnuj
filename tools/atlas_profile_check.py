from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 for blocked in [False,True]:
  t=b.new_page(viewport={'width':1366,'height':800})
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  if blocked:t.route('**/sections.js*',lambda route:route.abort())
  t.goto('http://127.0.0.1:4175/atlas.html?v=42')
  assert not errors,errors
  assert t.is_visible('.profile')!=blocked
  assert 'Pachad' in t.inner_text('#facts')
  t.locator('.fort-choice').nth(1).click()
  assert 'Gunjavane' in t.inner_text('#facts')
  print('PASS atlas with profile blocked:',blocked)
  t.close()
 b.close()
