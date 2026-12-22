import json,sys,urllib.request
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
BASE='http://localhost:8814/cartoons/panda-supermarket/'
PLAY="window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.getAttribute('src'));return Promise.resolve()};window.__ev=[];['attempt','complete'].forEach(function(n){window.addEventListener('liam-cartoon:'+n,function(e){window.__ev.push([n,e.detail])})});"
def mk(b,pid='kid1',w=1000,h=800,init=''):
    ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]; ext=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith(('http://localhost','data:')) else None)
    pg.add_init_script("localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:%s}));%s"%(json.dumps(pid),PLAY+init)); pg.goto(BASE+'index.html'); pg.wait_for_timeout(400); return ctx,pg,errs,ext
with sync_playwright() as p:
    b=p.chromium.launch(); ctx,pg,errs,ext=mk(b)
    ep=pg.evaluate("EPISODE"); chk('14 lines, 6 scenes, 4 questions, 154 seconds',len(ep)==14 and len({l['scene'] for l in ep})==6 and sum(1 for l in ep if l.get('quiz'))==4 and sum(l['seconds'] for l in ep)==154)
    chk('recorded narration is the default source',pg.evaluate("document.getElementById('source').value")=='file')
    files=[l['audio'] for l in ep]+[l['quiz']['audio'] for l in ep if l.get('quiz')]+['assets/scene%d.webp'%i for i in range(1,7)]+['assets/apple.svg','assets/banana.svg','assets/watermelon.svg']
    chk('all %d audio / image files served'%len(files),all(urllib.request.urlopen(BASE+f).status==200 for f in files))
    pg.evaluate("EPISODE.forEach(x=>x.seconds=.3)"); pg.click('#start'); pg.wait_for_timeout(300)
    chk('first line plays its recorded clip',pg.evaluate("window.__played")[0]==ep[0]['audio'])
    wrong_done=0
    for q in range(4):
        pg.wait_for_selector('#quiz:not([hidden])',timeout=15000); ans=[l for l in ep if l.get('quiz')][q]['quiz']['answer']
        if q==0:
            chk('fruit questions show a picture that loads',pg.evaluate("[...document.querySelectorAll('#options img')].every(i=>i.complete&&i.naturalWidth>0)") and pg.locator('#options img').count()==3)
        wrong=[i for i in range(pg.locator('#options button').count()) if i!=ans][0]
        pg.locator('#options button').nth(wrong).click(); pg.wait_for_timeout(100)
        pg.locator('#options button').nth(ans).click(); pg.wait_for_timeout(100)
        pg.click('#next'); pg.wait_for_timeout(100)
    pg.wait_for_selector('#overlay h2:has-text("冒险完成")',timeout=15000)
    ev=pg.evaluate("window.__ev"); att=[e[1] for e in ev if e[0]=='attempt']; comp=[e[1] for e in ev if e[0]=='complete']
    chk('8 attempts (wrong then right for each question): first unassisted, retry assisted',len(att)==8 and [a['assisted'] for a in att]==[False,True]*4 and [a['correct'] for a in att]==[False,True]*4)
    chk('events carry the real profile id and unique ids',all(a['profileId']=='kid1' for a in att+comp) and len({a['id'] for a in att})==8)
    chk('one complete event: 4 questions, 154 s',len(comp)==1 and comp[0]['questionsCompleted']==4 and comp[0]['storySeconds']==154)
    g=pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast')||'{}')"); chk('completion remembered for kid1 only (watched, not mastery)',g.get('kid1',{}).get('panda-supermarket-01',{}).get('done')==True and list(g.keys())==['kid1'])
    chk('nothing scored into the Forest (word-level questions)',pg.evaluate("localStorage.getItem('zhForest')") is None)
    pg.evaluate("window.dispatchEvent(new CustomEvent('liam-cartoon:complete',{detail:{id:'x',episodeId:'panda-supermarket-01',profileId:'someone-else',questionsCompleted:4}}))")
    chk('completion for another profile id is ignored',list(pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast'))").keys())==['kid1'])
    chk('no off-origin requests',not ext); chk('no page errors',not errs); ctx.close()
    # pause when the page is hidden, captions toggles, restart
    ctx,pg,errs,ext=mk(b); pg.evaluate("EPISODE.forEach(x=>x.seconds=30)"); pg.click('#start'); pg.wait_for_timeout(300)
    chk('pinyin shown, English hidden by default',pg.is_visible('#py') and pg.is_hidden('#en'))
    pg.evaluate("Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(200)
    chk('hiding the page pauses the story',pg.inner_text('#pause').startswith('▶'))
    pg.click('#restart'); pg.wait_for_timeout(200); chk('restart starts a new run',pg.evaluate("window.__ev.filter(e=>e[0]=='attempt').length")==0 and pg.inner_text('#zh').startswith('今天，乐乐'))
    ctx.close()
    # real Chromium phone-size, no stubs
    ctx=b.new_context(viewport={'width':390,'height':800}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    try: pg.goto(BASE+'index.html'); pg.wait_for_timeout(1200); chk('real Chromium phone-size: loads, no horizontal scroll',pg.is_visible('#start') and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and not errs)
    except Exception: chk('real Chromium phone-size: loads',False)
    ctx.close()
    # entry from the Video Study Plan page
    ctx=b.new_context(viewport={'width':1000,'height':800}); pg=ctx.new_page(); pg.add_init_script("window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;"); pg.goto('http://localhost:8814/chinese.html'); pg.wait_for_timeout(800)
    pg.evaluate("startActivity('vplan')"); pg.wait_for_timeout(300); chk('video plan page links to the cartoon',pg.locator('#vplan a[href="cartoons/panda-supermarket/index.html"]').count()==1)
    pg.click('#vplan a[href="cartoons/panda-supermarket/index.html"]'); pg.wait_for_timeout(600); chk('card opens the cartoon',pg.url.endswith('panda-supermarket/index.html') and pg.is_visible('#start')); ctx.close()
    b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
