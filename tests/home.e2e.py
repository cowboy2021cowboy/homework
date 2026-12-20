import json,sys,datetime
from playwright.sync_api import sync_playwright
ok=[0,0]
def chk(n,c):
    ok[1]+=1; ok[0]+=bool(c); print(('PASS ' if c else 'FAIL ')+n)
today=datetime.date.today().isoformat()
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1280,'height':800}); pg=ctx.new_page()
    errs=[]; reqs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('request',lambda r:reqs.append(r.url))
    pg.goto('http://localhost:8806/chinese.html'); pg.wait_for_timeout(800)
    chk('premium home visible by default',pg.is_visible('#premiumHome h1'))
    chk('old title/lesson tile hidden in premium mode',not pg.is_visible('#menu>.lessonTile') and not pg.is_visible('.container>h1'))
    chk('4 world cards',pg.locator('.ph-world').count()==4)
    chk('greeting uses real nickname','Liam' in pg.inner_text('.ph-copy h1'))
    chk('3 recommended books from catalog',pg.locator('.ph-books a').count()==3 and all(pg.locator('.ph-books img').nth(i).evaluate('i=>i.naturalWidth>0') for i in range(3)))
    chk('3 characters shown',pg.locator('.ph-chars button').count()==3)
    chk('no fake numbers: stars equals real stars',pg.inner_text('.ph-stats span').strip()=='⭐ '+str(pg.evaluate('stars')))
    # seed real data: stars, streak, book today, chef today
    snap=pg.evaluate('''()=>{const pid=V2.active,t=v2Today(),d=new Date(),f=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
      V2.daily[pid]=V2.daily[pid]||{};for(let i=0;i<3;i++){const x=new Date();x.setDate(d.getDate()-i);V2.daily[pid][f(x)]={sec:300,n:5,ok:4}}
      v2Save();localStorage.setItem('zhBookResume',JSON.stringify({schema:1,byProfile:{[pid]:{'fox-sharing':{page:2,runs:1,updated:Date.now()}}}}));
      localStorage.setItem('zhGameLast',JSON.stringify({[pid]:{'panda-chef':{stars:15,orders:6,date:new Date().toISOString()}}}));
      localStorage.setItem('zhStars','42');return {zhV2:localStorage.getItem('zhV2')}}''')
    pg.reload(); pg.wait_for_timeout(800)
    chk('streak 3 days from real daily records','连学 3 天' in pg.inner_text('.ph-stats'))
    chk('stars 42 read from zhStars','42' in pg.inner_text('.ph-stats'))
    chk('book + chef ticks reflect real records',pg.locator('.ph-task.done:has-text("读一本绘本")').count()==1 and pg.locator('.ph-task.done:has-text("熊猫小厨师")').count()==1 and pg.locator('.ph-task:not(.done):has-text("完成今日冒险")').count()==1)
    before={k:pg.evaluate(f"localStorage.getItem('{k}')") for k in ['zhV2','zhStars','zhBookResume','zhGameLast']}
    pg.click('.ph-copy .ph-go'); pg.wait_for_timeout(500)
    chk('start adventure opens the real V2 session',pg.is_visible('#v2sess'))
    pg.evaluate('showMenu()'); pg.wait_for_timeout(400)
    chk('back at premium home after showMenu',pg.is_visible('#premiumHome h1'))
    pg.click('.ph-world >> nth=3'); pg.wait_for_timeout(400)
    chk('video theater opens Video Study Plan',pg.evaluate("document.getElementById('vplan').classList.contains('active')") and not pg.evaluate("document.body.classList.contains('ph-on')"))
    pg.evaluate('showMenu()'); pg.wait_for_timeout(300)
    pg.click('#phNav >> text=家长'); pg.wait_for_timeout(400)
    chk('parent button opens the existing parent gate',pg.is_visible('#v2Gate'))
    pg.evaluate('showMenu()'); pg.wait_for_timeout(300)
    pg.click('#phNav >> text=成就'); pg.wait_for_timeout(300)
    chk('achievements dialog shows real stars',pg.evaluate("document.getElementById('phPanel').open") and '42' in pg.inner_text('#phPanel'))
    pg.keyboard.press('Escape')
    pg.click('#phNav >> text=游戏'); pg.wait_for_timeout(400)
    chk('Games nav opens the Game Island sub-page',pg.is_visible('.ph-gamegrid') and '冒险游戏岛' in pg.inner_text('.ph-gamehero h1'))
    chk('sub-page: old games card hidden, Panda Chef card links to the game',not pg.is_visible('#gamesCard') and pg.get_attribute('.ph-gamecard','href')=='games/panda-chef/index.html' and '15 颗星' in pg.inner_text('.ph-gamecard'))
    chk('sub-page has no Jump Quest / Bubble Pop',('Jump' not in pg.inner_text('#premiumHome')) and ('Bubble' not in pg.inner_text('#premiumHome')))
    pg.go_back(); pg.wait_for_timeout(400)
    chk('browser Back returns from sub-page to home',pg.is_visible('.ph-worlds') and not pg.is_visible('.ph-gamegrid'))
    pg.click('.ph-world >> nth=2'); pg.wait_for_timeout(300)
    chk('Game Island world card opens the sub-page',pg.is_visible('.ph-gamegrid'))
    pg.click('.ph-backbtn'); pg.wait_for_timeout(300)
    chk('Back button returns to home',pg.is_visible('.ph-worlds'))
    pg.click('.ph-world >> nth=2'); pg.wait_for_timeout(200); pg.evaluate("showMenu()"); pg.wait_for_timeout(300)
    chk('returning to menu from another screen lands on home',pg.is_visible('.ph-worlds'))
    chk('home.js wrote nothing to stars/book/game records',all(pg.evaluate(f"localStorage.getItem('{k}')")==v for k,v in before.items() if k!='zhV2'))
    # classic toggle
    pg.evaluate('window.scrollTo(0,0)'); pg.click('.ph-classic button'); pg.wait_for_timeout(300)
    chk('classic mode shows old home',pg.is_visible('#menu>.lessonTile') and not pg.is_visible('#premiumHome h1'))
    chk('classic games area: no Jump Quest / Bubble Pop / level picker, Panda Chef kept',not pg.is_visible('#studyPicker') and 'Jump' not in pg.inner_text('#gamesCard') and 'Bubble' not in pg.inner_text('#gamesCard') and '熊猫小厨师' in pg.inner_text('#gamesCard'))
    chk('pref saved in zhHomeMode only',pg.evaluate("localStorage.getItem('zhHomeMode')")=='classic')
    pg.reload(); pg.wait_for_timeout(600)
    chk('classic preference survives reload',pg.is_visible('#menu>.lessonTile'))
    pg.click('.ph-back button'); pg.wait_for_timeout(300)
    chk('can switch back to new home',pg.is_visible('#premiumHome h1'))
    # other screens keep old layout
    pg.evaluate("startActivity('vplan')"); pg.wait_for_timeout(200)
    chk('other screens not affected (700px container)',pg.evaluate("getComputedStyle(document.querySelector('.container')).maxWidth")=='700px')
    # phone
    pg.evaluate('showMenu()'); pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(300)
    chk('phone: no horizontal overflow',not pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
    pg.screenshot(path='/home/claude/in/home_phone_real.png')
    pg.set_viewport_size({'width':960,'height':600}); pg.wait_for_timeout(300)
    chk('fire: no horizontal overflow',not pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
    pg.set_viewport_size({'width':1280,'height':800}); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/in/home_desk_real.png')
    ext=[u for u in reqs if not u.startswith('http://localhost') and not u.startswith('data:')]
    chk('no external requests from the new home (jsdelivr is the old page)',all('jsdelivr' in u for u in ext))
    chk('no page errors',not errs); 
    if errs: print(errs)
    b.close()
print(ok[0],'/',ok[1]); sys.exit(0 if ok[0]==ok[1] else 1)
