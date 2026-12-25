import json,sys,urllib.request
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
BASE='http://localhost:8814/cartoons/supermarket-motion-premium/'
INIT="window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.getAttribute('src'));return Promise.resolve()};window.__ev=[];['attempt','complete'].forEach(n=>addEventListener('liam-cartoon:'+n,e=>__ev.push([n,e.detail])));window.__tts=0;if(window.speechSynthesis)speechSynthesis.speak=function(){window.__tts++};localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:'kid1'}));"
with sync_playwright() as p:
    b=p.chromium.launch()
    def mk(w=1000,h=760):
        ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script(INIT); pg.goto(BASE+'index.html'); pg.wait_for_timeout(700); return ctx,pg,errs
    ctx,pg,errs=mk()
    chk('six scenes, 25 lines, five questions, longer than 1:45 without the questions',pg.evaluate("scenes.length===6&&scenes.flatMap(s=>s.lines).length===25&&scenes.filter(s=>s.q).length===5&&total>90"))
    chk('every line and question has a served voice clip',all(urllib.request.urlopen(BASE+f).status==200 for f in pg.evaluate("scenes.flatMap(s=>[...s.lines.map(l=>l[0]),...(s.q?[s.q[0]]:[])]).concat(['ok','no','end']).map(i=>MOTION_CLIPS[i].f)")))
    chk('all pictures load',pg.evaluate("Promise.all(Object.values(img).map(i=>i.decode().then(()=>1,()=>0))).then(a=>a.length>45&&a.every(Boolean))"))
    chk('back to the cinema',pg.locator('a.back').get_attribute('href')=='../../cinema.html')
    pg.click('#big'); pg.wait_for_timeout(300); chk('first clip plays, no device speech',pg.evaluate("__played[0]")=='audio/s00.mp3' and pg.evaluate("__tts")==0)
    pg.click('#play'); chk('pause',pg.evaluate("running")==False); pg.evaluate("window.QUICK=1"); pg.click('#play')
    for q in range(5):
        pg.wait_for_selector('#quiz:not([hidden]) #qOpts button',timeout=20000); a=pg.evaluate("scenes[i].q[3]")
        if q==0: pg.locator('#qOpts button').nth((a+1)%3).click(); pg.wait_for_timeout(100)
        pg.locator('#qOpts button').nth(a).click(); pg.wait_for_function("!waiting&&document.getElementById('quiz').hidden")
    pg.wait_for_function("finished",timeout=20000); ev=pg.evaluate("__ev"); at=[e[1] for e in ev if e[0]=='attempt']; done=[e[1] for e in ev if e[0]=='complete']
    chk('six attempts, retry is assisted',len(at)==6 and [x['correct'] for x in at][:2]==[False,True] and at[1]['assisted'] and not at[2]['assisted'])
    chk('one complete event for the active child',len(done)==1 and done[0]['profileId']=='kid1' and done[0]['questionsCompleted']==5)
    chk('remembered as watched once, nothing scored',pg.evaluate("JSON.parse(localStorage.zhGameLast).kid1['panda-supermarket-premium'].times")==1 and pg.evaluate("localStorage.zhForest")is None)
    pg.evaluate("void dispatchEvent(new CustomEvent('liam-cartoon:complete',{detail:{episodeId:'supermarket-motion-premium',profileId:'someone-else'}}))"); chk('other child ignored',pg.evaluate("Object.keys(JSON.parse(localStorage.zhGameLast)).join()")=='kid1')
    chk('things in the cart add up',pg.evaluate("(()=>{window.QUICK=0;jump(2,3);running=true;for(let q=0;q<130;q++){advance(1/30);if(k===3&&i===2)draw();if(waiting)break}return cart.join()})()")=='apple,apple,banana,banana,banana'); chk('no page errors '+str(errs),not errs); ctx.close()
    ctx,pg,errs=mk(); pg.evaluate("void(HTMLMediaElement.prototype.play=()=>Promise.reject(new Error('blocked')))"); pg.click('#big'); pg.wait_for_timeout(400); chk('blocked clip falls back to device speech',pg.evaluate("__tts")>=1 and not errs); ctx.close()
    for w,h in ((1280,720),(768,1024),(390,780),(844,390)):
        ctx,pg,errs=mk(w,h); pg.click('#big'); pg.evaluate("jump(0,3);t=99;advance(.01)"); pg.wait_for_timeout(200); r=pg.evaluate("(()=>{const q=document.getElementById('quiz').getBoundingClientRect(),c=document.querySelector('footer').getBoundingClientRect();return [document.documentElement.scrollWidth,document.documentElement.scrollHeight,q.top,q.bottom,c.bottom]})()"); chk('%dx%d one screen, question and buttons visible %s'%(w,h,r),r[0]<=w and r[1]<=h and r[2]>=0 and r[3]<=h and r[4]<=h); ctx.close()
    # the cinema
    ctx=b.new_context(viewport={'width':390,'height':780}); pg=ctx.new_page(); pg.add_init_script("localStorage.setItem('zhV2',JSON.stringify({active:'kid1'}));localStorage.setItem('zhGameLast',JSON.stringify({kid1:{'panda-supermarket-premium':{done:true,times:3}}}));localStorage.setItem('zhVSets',JSON.stringify([{id:'v',title:'x',videos:[{title:'My family',url:'https://www.youtube.com/watch?v=a'},{title:'bad',url:'javascript:alert(1)'}]}]))"); pg.goto('http://localhost:8814/cinema.html')
    chk('cinema: back button on screen',pg.is_visible('a.home') and pg.locator('a.home').get_attribute('href')=='chinese.html'); chk('cinema: three cartoons',all(pg.locator('main a[href="cartoons/%s/index.html"]'%c).count()==1 for c in ('supermarket-motion-premium','panda-supermarket','supermarket-v4')))
    chk('cinema: shows how often it was watched',pg.locator('[data-seen="panda-supermarket-premium"]').inner_text()=='看过 3 遍'); chk('cinema: only real YouTube links',pg.locator('.vid').count()==1); chk('cinema: fits a phone',pg.evaluate('document.documentElement.scrollWidth')<=390); ctx.close(); b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
