from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel="chrome")
 t=b.new_page(viewport={"width":1366,"height":800})
 t.set_default_timeout(7000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 base='http://127.0.0.1:4175/'
 t.goto(base+'?v=45')
 def scale():
  t.wait_for_timeout(520)
  return t.evaluate("parseFloat(getComputedStyle(document.querySelector('.invitation'),'::before').scale)")
 start=scale()
 t.mouse.wheel(0,360)
 mid=scale()
 t.mouse.wheel(0,-360)
 end=scale()
 print('zoom',start,mid,end,flush=True)
 assert start==end and mid>start
 t.hover('#finder button')
 t.wait_for_timeout(420)
 assert t.locator('#finder button').evaluate('b=>getComputedStyle(b).translate')!='none'
 t.click('.questions summary')
 t.wait_for_timeout(420)
 assert t.locator('.questions details p').first.is_visible()
 t.goto(base+'atlas.html?v=45')
 t.hover('.preview')
 t.wait_for_timeout(820)
 assert t.locator('.sat').evaluate('el=>parseFloat(getComputedStyle(el).scale)>1')
 t.locator('.fort-choice').nth(1).click()
 t.click('#planFort')
 t.wait_for_selector('#rates')
 t.click('#rates summary')
 t.wait_for_timeout(450)
 assert t.locator('#stay').is_visible()
 t.set_viewport_size({'width':360,'height':760})
 t.click('.menu')
 t.wait_for_timeout(470)
 assert t.locator('#navigation').is_visible()
 t.keyboard.press('Escape')
 assert not t.is_visible('#navigation')
 assert not errors,errors
 print('hover and mobile menu OK')
 b.close()
