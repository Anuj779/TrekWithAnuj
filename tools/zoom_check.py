from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 t=b.new_page(viewport={'width':390,'height':844})
 t.goto('http://127.0.0.1:4175/?v=43')
 t.mouse.wheel(0,350)
 t.wait_for_timeout(500)
 assert t.evaluate("parseFloat(getComputedStyle(document.querySelector('.invitation'),'::before').scale)>1.01")
 t.emulate_media(reduced_motion='reduce')
 t.wait_for_timeout(500)
 assert t.evaluate("getComputedStyle(document.querySelector('.invitation'),'::before').scale==='none'")
 t.goto('http://127.0.0.1:4175/planner.html#sinhagad')
 t.wait_for_url('**/budget.html*')
 t.wait_for_selector('#miniCost')
 assert 'Trail Serif' in t.locator('h1').evaluate('e=>getComputedStyle(e).fontFamily')
 assert t.input_value('#fort')=='sinhagad'
 t.fill('#origin','Mumbai')
 assert t.input_value('#road')=='175'
 t.check('[value=plus]')
 assert t.inner_text('#miniCost')=='₹1,500 per person'
 t.click('.mobile-cost')
 assert t.inner_text('#total')=='₹3,000'
 print('Scroll zoom, reduced motion, old bookmarks, typography, mobile totals OK')
 b.close()

