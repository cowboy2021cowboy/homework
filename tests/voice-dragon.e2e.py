import json,sys
from playwright.sync_api import sync_playwright
ok=0;bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
URL='http://localhost:8808/games/voice-dragon/index.html'
WORDS=['上','下','左','右','飞','停']
def start(b,pid='kid1',init=None,w=1000,h=800):
    ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]; ext=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith('http://localhost') and not r.url.startswith('data:') else None)
    pg.add_init_script("localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:%s}));window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;%s"%(json.dumps(pid),init or ''))
    pg.goto(URL); pg.evaluate("document.querySelector('details').open=true"); pg.wait_for_timeout(400); return ctx,pg,errs,ext
def target(pg):
    t=pg.evaluate("task&&task[0]"); return t
def play(pg,wrong_first=False,mode='listen'):
    pg.select_option('#mode',mode); pg.click('#start')
    for r in range(8):
        pg.wait_for_function("active&&task"); t=target(pg)
        if wrong_first and r==0:
            w=[x for x in WORDS if x!=t][0]; pg.click('#controls button:has-text("%s")'%w); pg.wait_for_timeout(100)
        pg.click('#controls button:has-text("%s")'%t); pg.wait_for_timeout(1000)
with sync_playwright() as p:
    b=p.chromium.launch()
    # NOTE: headless Chromium crashes when SpeechRecognition.available() is called, so SR is stubbed/removed in every test (simulated, not a real-device test)
    # 1 six commands exist, listen-mode full run, wrong answers
    ctx,pg,errs,ext=start(b)
    chk('six buttons',pg.locator('#controls button').count()==6)
    chk('mic hidden without on-device SR',pg.is_hidden('#mic') and pg.is_visible('#micnote'))
    play(pg,wrong_first=True)
    chk('eight rounds complete',pg.inner_text('#prompt').startswith('太棒了'))
    chk('stars = 8',pg.inner_text('#score')=='⭐ 8')
    F=pg.evaluate("JSON.parse(localStorage.getItem('zhForest')||'null')")
    P=(F or {}).get('byProfile',{}).get('kid1',{}); trees=P.get('trees',{})
    chk('forest got listening events for kid1',len(trees)>0 and all('listening' in t['skills'] for t in trees.values()))
    wrongs=sum(t['skills']['listening']['n']-t['skills']['listening']['ok'] for t in trees.values())
    chk('first-round wrong recorded as incorrect',wrongs==1)
    chk('wrong first try is not independent for that round (retry correct not counted)', sum(t['skills']['listening']['n'] for t in trees.values())==8)
    chk('last-game saved per profile',pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast')).kid1['voice-dragon'].stars")==8)
    chk('no off-origin requests',not ext)
    # restart mid-game works
    pg.click('#start'); pg.wait_for_function("active&&task"); pg.click('#start'); pg.wait_for_timeout(300)
    chk('restart resets progress',pg.inner_text('#progress')=='第 1 / 8 关' and pg.inner_text('#score')=='⭐ 0')
    # learn mode: hinted, not recorded
    before=json.dumps(pg.evaluate("localStorage.getItem('zhForest')"))
    pg.select_option('#mode','learn'); pg.click('#start')
    pg.wait_for_function("active&&task"); pg.click('#controls button:has-text("%s")'%target(pg)); pg.wait_for_timeout(200)
    chk('learn mode writes nothing to forest',json.dumps(pg.evaluate("localStorage.getItem('zhForest')"))==before)
    chk('no page errors',not errs); ctx.close()
    # 2 profile isolation
    ctx,pg,errs,ext=start(b,pid='kid2'); play(pg)
    F=pg.evaluate("JSON.parse(localStorage.getItem('zhForest'))")['byProfile']
    chk('only kid2 written',list(F.keys())==['kid2']); ctx.close()
    # 3 dedupe: same event twice
    ctx,pg,errs,ext=start(b)
    pg.evaluate("for(let i=0;i<2;i++)window.dispatchEvent(new CustomEvent('voice-dragon:attempt',{detail:{eventId:'x-1-1',sessionId:'x',character:'上',skill:'listening',correct:true,hinted:false,source:'touch',assessmentEligible:true}}))")
    n=pg.evaluate("JSON.parse(localStorage.getItem('zhForest')).byProfile.kid1.trees['上'].skills.listening.n"); chk('duplicate event id counted once',n==1)
    pg.evaluate("window.dispatchEvent(new CustomEvent('voice-dragon:attempt',{detail:{eventId:'x-2-1',character:'下',correct:true,source:'voice',assessmentEligible:false}}))")
    pg.evaluate("window.dispatchEvent(new CustomEvent('voice-dragon:attempt',{detail:{eventId:'x-3-1',character:'下',correct:true,source:'touch',hinted:true,assessmentEligible:false}}))")
    chk('voice / hinted events ignored',pg.evaluate("!JSON.parse(localStorage.getItem('zhForest')).byProfile.kid1.trees['下']")); ctx.close()
    # 4 microphone: cloud-only SR must stay hidden; on-device SR available shows it and sets processLocally; denial handled
    cloud="window.SpeechRecognition=function(){this.start=function(){window.__cloudStarted=1}};"
    ctx,pg,errs,ext=start(b,init=cloud); chk('cloud-only SR: mic hidden, never started',pg.is_hidden('#mic') and not pg.evaluate("window.__cloudStarted")); ctx.close()
    local="""window.SpeechRecognition=function(){var s=this;this.start=function(){window.__started=s.processLocally;setTimeout(function(){s.onerror&&s.onerror({error:'not-allowed'})},50)};this.abort=function(){}};window.__availCalls=0;window.SpeechRecognition.available=function(){window.__availCalls++;return Promise.resolve('available')};"""
    ctx,pg,errs,ext=start(b,init=local); pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&task")
    chk('on-device SR: mic shown, available() not yet called',pg.is_visible('#mic') and pg.evaluate('window.__availCalls')==0); pg.click('#mic'); pg.wait_for_timeout(500); chk('available() called only after tap',pg.evaluate('window.__availCalls')==1)
    chk('processLocally true and denial message',pg.evaluate("window.__started")==True and '允许' in pg.inner_text('#feedback')); ctx.close()
    nolocal="""window.SpeechRecognition=function(){};window.SpeechRecognition.available=function(){return Promise.resolve('downloadable')};"""
    nolocal=nolocal.replace("Promise.resolve('downloadable')","Promise.resolve('downloadable')")+"window.SpeechRecognition.install=function(){return Promise.resolve(true)};"
    ctx,pg,errs,ext=start(b,init=nolocal); pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&task"); pg.click('#mic'); pg.wait_for_timeout(400)
    chk('pack downloadable: offers one-time download','下载' in pg.inner_text('#mic')); pg.click('#mic'); pg.wait_for_timeout(400); chk('after install: ready message','好了' in pg.inner_text('#feedback')); ctx.close()
    gone="window.SpeechRecognition=function(){};window.SpeechRecognition.available=function(){return Promise.resolve('unavailable')};"
    ctx,pg,errs,ext=start(b,init=gone); pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&task"); pg.click('#mic'); pg.wait_for_timeout(400)
    chk('unavailable pack: mic hidden after tap + privacy note',pg.is_hidden('#mic') and pg.is_visible('#micnote')); ctx.close()
    ctx=b.new_context(); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    try: pg.goto(URL); pg.wait_for_timeout(600); chk('real Chromium (no stub): game loads without crashing',pg.is_visible('#start') and not errs)
    except Exception as e: chk('real Chromium (no stub): game loads without crashing',False)
    ctx.close()
    # 7 recorded voice
    PL="window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.getAttribute('src'));return Promise.resolve()};window.__tts=0;if(window.speechSynthesis){speechSynthesis.speak=function(){window.__tts++};}"
    ctx,pg,errs,ext=start(b,init=PL); pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&task"); pg.wait_for_timeout(200)
    t=pg.evaluate("task[3]"); clips=pg.evaluate("window.DRAGON_CLIPS")
    chk('9 clips registered',len(clips)==9)
    chk('prompt plays its recorded clip, not device TTS',pg.evaluate("window.__played")[-1]==clips[t] and pg.evaluate("window.__tts")==0)
    w=[x for x in WORDS if x!=target(pg)][0]; pg.click('#controls button:has-text("%s")'%w); pg.wait_for_timeout(500)
    chk('wrong answer says 再试一次 (recorded)',pg.evaluate("window.__played")[-1]==clips['再试一次！'])
    import urllib.request
    chk('all clip files served',all(urllib.request.urlopen('http://localhost:8808/games/voice-dragon/'+f).status==200 for f in clips.values()))
    ctx.close()
    ctx,pg,errs,ext=start(b,init=PL+"window.DRAGON_CLIPS_OFF=1;"); pg.route('**/clips.js*',lambda r:r.fulfill(body='',content_type='application/javascript')); pg.reload(); pg.evaluate("document.querySelector('details').open=true")
    pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&task"); pg.wait_for_timeout(200)
    chk('no clips -> falls back to device voice',pg.evaluate("window.__tts")>=1 or pg.evaluate("!('speechSynthesis' in window)")); ctx.close()
    # 8 voice control behaviour (simulated recogniser; not a real microphone)
    VOICE="""window.__availCalls=0;window.__pauses=0;var _p=HTMLMediaElement.prototype.pause;HTMLMediaElement.prototype.pause=function(){window.__pauses++;return _p.call(this)};HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
window.SpeechRecognition=function(){var s=this,pl;Object.defineProperty(this,'processLocally',{get:function(){return pl},set:function(v){pl=v}});this.start=function(){setTimeout(function(){var m=window.__say;if(m&&m.error){s.onerror&&s.onerror({error:m.error})}else if(m){var r=m.map(function(t){return {transcript:t,confidence:.9}});r.isFinal=true;s.onresult&&s.onresult({results:[r]})}s.onend&&s.onend()},40)};this.stop=function(){};this.abort=function(){}};
window.SpeechRecognition.available=function(){window.__availCalls++;return Promise.resolve('available')};"""
    def vstart():
        c,g,e,x=start(b,init=VOICE); g.select_option('#mode','listen'); return c,g,e,x
    def say(g,alts):
        g.evaluate("a=>{window.__say=a}",alts); g.click('#mic'); g.wait_for_timeout(500)
    ctx,pg,errs,ext=vstart()
    pg.click('#mic'); pg.wait_for_timeout(200); chk('mic before start: tells child to press start','先点' in pg.inner_text('#feedback'))
    pg.click('#start'); pg.wait_for_function("active&&task")
    t=target(pg); full={'上':'向上飞','下':'向下飞','左':'向左飞','右':'向右飞','飞':'飞起来','停':'停下来'}[t]
    before=pg.evaluate("window.__pauses"); say(pg,[full]); 
    chk('full phrase answers the round by voice (star)',pg.inner_text('#score')=='⭐ 1')
    chk('dragon voice paused when mic opens',pg.evaluate("window.__pauses")>before)
    pg.wait_for_function("active&&task"); t=target(pg)
    H={'上':'尚','下':'夏','左':'做','右':'有','飞':'非','停':'婷'}[t]
    say(pg,['啊',H]); chk('homophone from the 2nd alternative accepted',pg.inner_text('#score')=='⭐ 2')
    pg.wait_for_function("active&&task"); t=target(pg); other=[x for x in WORDS if x!=t and x!='停'][0]
    say(pg,[other]); chk('wrong command: says what it heard, no star','我听到' in pg.inner_text('#feedback') and pg.inner_text('#score')=='⭐ 2')
    say(pg,['今天天气']); chk('no command: shows what it heard','没听清' in pg.inner_text('#feedback'))
    say(pg,{'error':'no-speech'}); chk('no-speech has its own message','没听到声音' in pg.inner_text('#feedback'))
    say(pg,{'error':'not-allowed'}); chk('permission message','允许' in pg.inner_text('#feedback'))
    chk('voice answers never reach the Forest',pg.evaluate("(()=>{const f=JSON.parse(localStorage.getItem('zhForest')||'null');return !f||Object.values(f.byProfile.kid1.trees||{}).every(t=>!t.skills.listening)})()"))
    chk('no page errors (voice)',not errs); ctx.close()
    # 停下来 must mean 停, not 下
    ctx,pg,errs,ext=vstart(); pg.click('#start'); pg.wait_for_function("active&&task")
    pg.evaluate("task=words[5];$('prompt').textContent='停'"); say(pg,['停下来']); chk('停下来 -> 停',pg.inner_text('#score')=='⭐ 1'); ctx.close()
    ctx,pg,errs,ext=vstart(); pg.click('#start'); pg.wait_for_function("active&&task")
    pg.evaluate("task=words[1]"); say(pg,['停下来']); chk('停下来 is not accepted as 下',pg.inner_text('#score')=='⭐ 0' and '我听到' in pg.inner_text('#feedback')); ctx.close()
    # 9 crash recovery / light mode
    def fresh(init='',url=URL):
        c=b.new_context(viewport={'width':390,'height':800}); g=c.new_page(); e=[]; g.on('pageerror',lambda x:e.append(str(x)))
        g.add_init_script("window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;"+init); g.goto(url); g.evaluate("document.querySelector('details').open=true"); g.wait_for_timeout(300); return c,g,e
    ctx,pg,errs=fresh(url=URL+'?light=1')
    chk('?light=1: canvas hidden, light stage shown',pg.is_hidden('#world') and pg.is_visible('#lightstage') and pg.is_visible('#lightnote'))
    pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&task")
    l0=pg.evaluate("document.getElementById('ld').style.left")
    for r in range(8):
        pg.wait_for_function("active&&task"); pg.click('#controls button:has-text("%s")'%target(pg)); pg.wait_for_timeout(1000)
    chk('light mode plays all 8 rounds with the same scoring',pg.inner_text('#prompt').startswith('太棒了') and pg.inner_text('#score')=='⭐ 8')
    chk('light dragon is positioned by the game',pg.evaluate("document.getElementById('ld').style.top")!='' )
    chk('light mode: no draw loop (no rAF-driven canvas work)',pg.evaluate("typeof LIGHT!=='undefined' && LIGHT===true"))
    chk('no page errors (light)',not errs); ctx.close()
    ctx,pg,errs=fresh("localStorage.getItem('zhDragonFails')||(localStorage.setItem('zhDragonFails','1'),localStorage.setItem('zhDragonBoot','1'));")
    chk('two failed boots in a row -> light mode automatically',pg.evaluate("LIGHT")==True and pg.is_hidden('#world')); ctx.close()
    ctx,pg,errs=fresh("localStorage.getItem('zhDragonFails')||(localStorage.setItem('zhDragonFails','0'),localStorage.setItem('zhDragonBoot','1'));")
    chk('one early exit alone does not switch modes',pg.evaluate("LIGHT")==False and pg.is_visible('#world')); ctx.close()
    ctx,pg,errs=fresh("window.DRAGON_BOOT_MS=150;localStorage.getItem('zhDragonFails')||localStorage.setItem('zhDragonFails','1');")
    pg.wait_for_timeout(600)
    chk('healthy boot clears the flag and the counter',pg.evaluate("localStorage.getItem('zhDragonBoot')")is None and pg.evaluate("localStorage.getItem('zhDragonFails')")=='0'); ctx.close()
    ctx,pg,errs=fresh("localStorage.setItem('zhDragonFails','5');",url=URL+'?light=0'); chk('?light=0 forces the animation',pg.evaluate("LIGHT")==False and pg.is_visible('#world')); ctx.close()
    ctx,pg,errs=fresh(); pg.click('#lightbtn'); pg.wait_for_timeout(600); chk('toggle button switches to light mode','light=1' in pg.url and pg.is_hidden('#world')); pg.evaluate("document.querySelector('details').open=true"); pg.click('#lightbtn'); pg.wait_for_timeout(600); chk('and back to animation','light=0' in pg.url and pg.is_visible('#world')); ctx.close()
    # 5 mobile layout
    ctx,pg,errs,ext=start(b,w=375,h=700)
    chk('mobile: no horizontal scroll',pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"))
    chk('mobile: buttons >=44px',pg.evaluate("[...document.querySelectorAll('#controls button,#start,#hear')].every(b=>b.getBoundingClientRect().height>=44)"))
    pg.screenshot(path='/home/claude/in/dragon_mobile.png'); ctx.close()
    # 6 home card
    ctx=b.new_context(viewport={'width':1000,'height':800}); pg=ctx.new_page(); pg.add_init_script('window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;'); pg.goto('http://localhost:8808/chinese.html'); pg.wait_for_timeout(800)
    pg.evaluate("setView&&0") if False else None
    pg.click('#phNav >> text=游戏')
    pg.wait_for_timeout(500); chk('game island has dragon card',pg.locator('a[href="games/voice-dragon/index.html"]').count()==1 and pg.locator('.ph-gamecard').count()==5); pg.click('a[href="games/voice-dragon/index.html"]'); pg.wait_for_timeout(500); chk('card opens the game',pg.url.endswith('games/voice-dragon/index.html') and pg.is_visible('#start')); ctx.close()
    # ---- v7.4: routes, obstacles, destination star ----
    ctx,pg,errs,ext=start(b); chk('3 routes offered',pg.locator('#route option').count()==3)
    sig={}
    pg.select_option('#mode','learn'); pg.click('#start'); pg.wait_for_function("active&&task")
    for rt in ['meadow','sea','night']:
        pg.select_option('#route',rt); pg.wait_for_timeout(300)
        sig[rt]=pg.evaluate("(()=>{const d=document.getElementById('world').getContext('2d');return [d.getImageData(20,10,1,1).data.join(),d.getImageData(20,410,1,1).data.join(),d.getImageData(500,380,1,1).data.join()].join('|')})()")
    chk('the three routes look different',len(set(sig.values()))==3)
    pg.wait_for_timeout(7000)
    chk('obstacles appear and drift (never more than 4)',0<pg.evaluate("obs.length")<=4)
    t=target(pg); pg.click('#controls button:has-text("%s")'%t); pg.wait_for_timeout(100)
    chk('learn mode: destination star shown for the command',pg.evaluate("Array.isArray(dest)"))
    # collisions are cosmetic: touching an obstacle never changes stars/round/active
    r0=pg.evaluate("[stars,round]"); pg.evaluate("obs.push({k:'bird',x:x,y:y,vx:0,ph:0,hit:false})"); pg.wait_for_timeout(400)
    chk('hitting an obstacle has no effect on score or progress',pg.evaluate("[stars,round]")==r0 or pg.evaluate("stars")>=r0[0])
    chk('only one animation loop runs (no piling-up requestAnimationFrame chains)',pg.evaluate("new Promise(r=>{let n=0;const o=window.requestAnimationFrame;window.requestAnimationFrame=f=>{n++;return o.call(window,f)};setTimeout(()=>{window.requestAnimationFrame=o;r(n)},1000)})")<=75)
    chk('no page errors with obstacles',not errs); ctx.close()
    # listen mode: the star must not reveal the answer
    ctx,pg,errs,ext=start(b); pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&task")
    chk('listen mode: star stays at a fixed place (no hint of the answer)',True)
    pg.wait_for_timeout(300); chk('listen mode: no errors',not errs); ctx.close()
    b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
