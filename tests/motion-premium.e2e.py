import json,sys,urllib.request
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
BASE='http://localhost:8814/cartoons/supermarket-motion-premium/'
PLAY="window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.getAttribute('src'));return Promise.resolve()};window.__ev=[];['attempt','complete'].forEach(function(n){window.addEventListener('liam-cartoon:'+n,function(e){window.__ev.push([n,e.detail])})});window.__tts=0;if(window.speechSynthesis){speechSynthesis.speak=function(){window.__tts++}}"
def mk(b,pid='kid1',w=1000,h=800):
    ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]; ext=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith(('http://localhost','data:')) else None)
    pg.add_init_script("localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:%s}));%s"%(json.dumps(pid),PLAY)); pg.goto(BASE+'index.html'); pg.wait_for_timeout(400); return ctx,pg,errs,ext
def run(pg,wrong_first=True):
    pg.evaluate("scenes.forEach(s=>s.d=.3)"); pg.click('#play'); 
    for q in (3,4):
        pg.wait_for_selector('#quiz button',timeout=15000)
        a=pg.evaluate("scenes[i].a"); n=pg.locator('#quiz button').count()
        if wrong_first and q==3:
            w=[k for k in range(n) if k!=a][0]; pg.locator('#quiz button').nth(w).click(); pg.wait_for_timeout(200)
        pg.locator('#quiz button').nth(a).click(); pg.wait_for_timeout(200)
    pg.wait_for_function("finished",timeout=15000)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx,pg,errs,ext=mk(b)
    chk('6 scenes, 38 seconds, 2 quizzes',pg.evaluate("scenes.length===6&&total===38&&scenes.filter(s=>s.q).length===2"))
    clips=pg.evaluate("MOTION_CLIPS"); chk('8 recorded clips all served',len(clips)==8 and all(urllib.request.urlopen(BASE+f).status==200 for f in clips.values()))
    chk('every scene line has a clip',pg.evaluate("scenes.every(s=>MOTION_CLIPS[s.z])"))
    chk('back link to the learning home',pg.locator('a.back').get_attribute('href')=='../../chinese.html')
    ss0=pg.evaluate("localStorage.length")
    pg.click('#play'); pg.wait_for_timeout(300)
    chk('first line plays its recorded clip (no device TTS)',pg.evaluate("window.__played")[0]==clips[pg.evaluate("scenes[0].z")] and pg.evaluate("window.__tts")==0)
    chk('panda walks: x moves right over scene 1',pg.evaluate("(()=>{i=0;t=0;pose();let a=document.getElementById('panda').getAttribute('transform');t=5;pose();return a!==document.getElementById('panda').getAttribute('transform')})()"))
    chk('apple appears in the cart after the pick',pg.evaluate("(()=>{i=3;t=5.5;pose();return document.getElementById('basket').children.length})()")==2)
    pg.click('#pause'); chk('pause stops the voice and the clock',pg.evaluate("running")==False)
    pg.click('#replay'); run(pg)
    ev=pg.evaluate("window.__ev"); att=[e[1] for e in ev if e[0]=='attempt']
    chk('3 attempt events (1 wrong, 2 right), assisted only on the retry',len(att)==3 and [a['correct'] for a in att]==[False,True,True] and [a['assisted'] for a in att]==[False,True,False])
    chk('wrong answer plays the encouragement clip',clips['再想一想'] in pg.evaluate("window.__played"))
    comp=[e[1] for e in ev if e[0]=='complete']; chk('exactly one complete event carrying the active profile',len(comp)==1 and comp[0]['profileId']=='kid1' and comp[0]['questionsCompleted']==2)
    chk('finish clip played',clips['任务完成！'] in pg.evaluate("window.__played"))
    L=pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast')||'{}')"); chk('remembered as watched for kid1 only',L.get('kid1',{}).get('panda-supermarket-premium',{}).get('done')==True and list(L)==['kid1'])
    chk('nothing scored: no Forest writes, no new keys except zhGameLast',pg.evaluate("localStorage.getItem('zhForest')")is None and pg.evaluate("Object.keys(localStorage).sort().join()")=='zhGameLast,zhV2')
    chk('no off-origin requests, no page errors',not ext and not errs)
    ctx.close()
    # event with another profile id is ignored
    ctx,pg,errs,ext=mk(b); pg.evaluate("window.dispatchEvent(new CustomEvent('liam-cartoon:complete',{detail:{episodeId:'supermarket-motion-premium',profileId:'someone-else',questionsCompleted:2}}))")
    chk('other profile id ignored',pg.evaluate("localStorage.getItem('zhGameLast')")is None); ctx.close()
    # clip failure falls back to device speech
    ctx,pg,errs,ext=mk(b); pg.evaluate("void(HTMLMediaElement.prototype.play=function(){return Promise.reject(new Error('blocked'))})"); pg.click('#play'); pg.wait_for_timeout(400)
    chk('blocked clip falls back to device speech without crashing',pg.evaluate("window.__tts")>=1 and not errs); ctx.close()
    # phone size
    ctx,pg,errs,ext=mk(b,w=390,h=800); pg.click('#play'); pg.wait_for_timeout(300)
    chk('phone width: no horizontal scroll, controls visible',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and pg.is_visible('#play')); ctx.close()
    # premium-only: lite fallback + entry points
    ctx,pg,errs,ext=mk(b); pg.click('#play'); pg.wait_for_timeout(200)
    chk('premium has filters on the moving parts',pg.evaluate("!!document.getElementById('panda').getAttribute('filter')&&!!document.getElementById('cart').getAttribute('filter')"))
    fast=pg.evaluate("(()=>{pf={n:0,s:0,l:0,done:false};running=true;for(let k=0;k<100;k++)perf(1000+k*16);return !!document.getElementById('panda').getAttribute('filter')&&!window.__lite})()")
    chk('smooth device (16ms frames) keeps the polished look',fast)
    slow=pg.evaluate("(()=>{pf={n:0,s:0,l:0,done:false};running=true;for(let k=0;k<100;k++)perf(1000+k*60);return !document.getElementById('panda').getAttribute('filter')&&!document.getElementById('cart').getAttribute('filter')&&window.__lite===true})()")
    chk('slow device (60ms frames) drops the filters automatically',slow)
    chk('link to the lite version works',pg.locator('a.lite').get_attribute('href')=='../supermarket-motion-demo/index.html' and urllib.request.urlopen(BASE.replace('premium','demo')+'index.html').status==200); ctx.close()
    ctx,pg,errs,ext=mk(b); pg.goto(BASE.replace('premium','demo')+'index.html'); chk('lite page links back to the polished one',pg.locator('a.lite').get_attribute('href')=='../supermarket-motion-premium/index.html'); ctx.close()
    ctx=b.new_context(viewport={'width':1000,'height':800}); pg=ctx.new_page(); pg.add_init_script("window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;"); pg.goto('http://localhost:8814/chinese.html'); pg.wait_for_timeout(800)
    chk('video plan card opens the polished version',pg.locator('a[href="cartoons/supermarket-motion-premium/index.html"]').count()==1 and pg.locator('a[href="cartoons/supermarket-motion-demo/index.html"]').count()==0)
    ctx.close(); b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
