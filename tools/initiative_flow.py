from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':375,'height':812})
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(8000)
 t.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.testPlan=text}}})")
 def widths():
  for w in [320,768,821,1024,1440,375]:
   t.set_viewport_size({'width':w,'height':812})
   assert t.evaluate('document.documentElement.scrollWidth')==w,(t.url,w,t.evaluate('document.documentElement.scrollWidth'))
 t.goto('http://127.0.0.1:4175/?v=43')
 widths()
 t.select_option('[name=district]','Raigad')
 t.select_option('[name=days]','2')
 assert t.is_visible('.noMatch')
 t.click('.noMatch button')
 t.select_option('[name=district]','Pune')
 t.select_option('[name=days]','1')
 t.click('#finder button')
 t.wait_for_selector('#filters button')
 assert t.locator('.fort-choice:visible').count()==1
 assert t.inner_text('#readoutName')=='Sinhagad Fort'
 t.click('#filters button')
 widths()
 t.click('#replayRidge')
 t.click('#skipRidge')
 t.fill('#search','Gunjavane')
 t.press('#search','Enter')
 assert 'Gunjavane' in t.inner_text('#facts')
 t.click('#log')
 t.fill('#visit textarea','Test visit')
 t.click('#visit .primary')
 t.wait_for_selector('.journal .jump')
 print(t.url,t.get_attribute('#planFort','href'),errors);t.click('#planFort');t.wait_for_load_state('load');print(t.url,t.input_value('#fort'),errors)
 assert t.input_value('#fort')=='rajgad'
 widths()
 assert t.input_value('#nights')=='1'
 t.click('#copyBudget')
 assert 'Rajgad Fort' in t.evaluate('window.testPlan')
 t.fill('#origin','My own town')
 assert t.is_disabled('#copyBudget')
 t.fill('#road','100')
 t.fill('#people','5')
 t.check('[value=car]')
 t.check('[value=basic]')
 assert t.inner_text('#total')=='₹8,200',t.inner_text('#total')
 assert t.inner_text('#each')=='₹1,640'
 t.click('#rates summary')
 t.fill('#extra','300')
 assert t.inner_text('#total')=='₹8,500'
 t.click('#mapLink')
 t.click('#approach')
 t.click('#cinematic')
 t.click('#leaveFilm')
 t.click('#approach')
 assert not errors,errors
 print('PASS finder, sizes, atlas, panorama, journal, budget, custom costs, route, cinema')
 b.close()

