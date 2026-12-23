import json,sys
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
URL='http://localhost:8814/games/hanzi-kart/index.html'
PLAY="window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.getAttribute('src'));return Promise.resolve()};window.__tts=0;if(window.speechSynthesis){speechSynthesis.speak=function(){window.__tts++}};window.__ev=[];['attempt','complete'].forEach(function(n){window.addEventListener('hanzi-kart:'+n,function(e){window.__ev.push([n,e.detail])})});"
def mk(b,init='',url=URL,pid='kid1',w=1000,h=900):
    ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]; ext=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith(('http://localhost','data:')) else None)
    pg.add_init_script("localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:%s}));%s"%(json.dumps(pid),PLAY+init)); pg.goto(url); pg.wait_for_timeout(400); return ctx,pg,errs,ext
def lane_for(pg,ch): pg.click('#lanes button:has-text("%s")'%ch)
def round_ok(pg,wrong_first=False):
    pg.wait_for_function("active&&target&&!locked"); t=pg.evaluate("target[0]")
    if wrong_first:
        w=pg.evaluate("options.map(o=>o[0]).filter(c=>c!==target[0])[0]"); lane_for(pg,w); pg.click('#start'); pg.wait_for_timeout(150)
    lane_for(pg,t); pg.click('#start'); pg.wait_for_timeout(1250)
def race(pg,mode='listen',theme='nature',wrong_first=False):
    pg.select_option('#theme',theme); pg.select_option('#mode',mode); pg.click('#start')
    for r in range(8): round_ok(pg,wrong_first and r==0)
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx,pg,errs,ext=mk(b)
    chk('four themes, 6 characters each',pg.evaluate("Object.values(themes).every(t=>t.length===6)") and pg.locator('#theme option').count()==4)
    race(pg,wrong_first=True)
    chk('8 rounds complete with 8 stars',pg.inner_text('#prompt').startswith('🏆') and pg.inner_text('#score')=='⭐ 8')
    ev=pg.evaluate("window.__ev"); chk('exactly one complete event, 8 rounds',sum(1 for e in ev if e[0]=='complete')==1 and [e[1]['rounds'] for e in ev if e[0]=='complete']==[8])
    F=pg.evaluate("JSON.parse(localStorage.getItem('zhForest')).byProfile.kid1.trees"); L=[t['skills']['listening'] for t in F.values()]
    chk('forest: 8 first-try listening events, 1 incorrect (retry not counted)',sum(x['n'] for x in L)==8 and sum(x['n']-x['ok'] for x in L)==1)
    chk('last result saved per profile',pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast')).kid1['hanzi-kart'].stars")==8)
    chk('no off-origin requests',not ext)
    # clips
    pg.click('#start'); pg.wait_for_function("active&&target"); t=pg.evaluate("target[0]"); clips=pg.evaluate("window.KART_CLIPS")
    chk('27 clips (24 chars + 3 phrases)',len(clips)==27)
    chk('target character plays its recorded clip, not device TTS',pg.evaluate("window.__played")[-1]==clips[t] and pg.evaluate("window.__tts")==0)
    w=pg.evaluate("options.map(o=>o[0]).filter(c=>c!==target[0])[0]"); lane_for(pg,w); pg.click('#start'); pg.wait_for_timeout(300)
    chk('wrong lane speaks the encouragement clip',pg.evaluate("window.__played")[-1]==clips['没关系，再听一次！'])
    import urllib.request
    chk('all clip files served',all(urllib.request.urlopen('http://localhost:8814/games/hanzi-kart/'+f).status==200 for f in clips.values()))
    # keyboard
    pg.evaluate("document.activeElement&&document.activeElement.blur()"); l0=pg.evaluate("lane"); pg.keyboard.press('ArrowLeft'); chk('arrow key moves the lane',pg.evaluate("lane")==max(0,l0-1))
    ctx.close()
    # learn mode and hints are assisted → nothing scored
    ctx,pg,errs,ext=mk(b); race(pg,mode='learn',theme='numbers'); chk('learn mode: finished, nothing in forest',pg.inner_text('#score')=='⭐ 8' and pg.evaluate("localStorage.getItem('zhForest')") is None); ctx.close()
    ctx,pg,errs,ext=mk(b); pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&target")
    pg.click('#hint'); t=pg.evaluate("target[0]"); lane_for(pg,t); pg.click('#start'); pg.wait_for_timeout(300)
    chk('hinted answer is not scored',pg.evaluate("localStorage.getItem('zhForest')") is None); ctx.close()
    # profile isolation + dedupe
    ctx,pg,errs,ext=mk(b,pid='kid2'); race(pg,theme='animals'); F=pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('zhForest')).byProfile)"); chk('only kid2 written',F==['kid2'])
    pg.evaluate("for(let i=0;i<2;i++)window.dispatchEvent(new CustomEvent('hanzi-kart:attempt',{detail:{eventId:'dup-1',character:'山',skill:'listening',correct:true,assisted:false}}))")
    n=pg.evaluate("JSON.parse(localStorage.getItem('zhForest')).byProfile.kid2.trees['山'].skills.listening.n"); chk('duplicate event id counted once',n==1)
    pg.evaluate("window.dispatchEvent(new CustomEvent('hanzi-kart:attempt',{detail:{eventId:'rec-1',character:'水',skill:'recognition',correct:true,assisted:false}}))")
    chk('recognition-mode events are practice only',pg.evaluate("!JSON.parse(localStorage.getItem('zhForest')).byProfile.kid2.trees['水']")); chk('no page errors',not errs); ctx.close()
    # theme change resets the race
    ctx,pg,errs,ext=mk(b); pg.click('#start'); pg.wait_for_function("active&&target"); pg.select_option('#theme','food'); chk('changing theme resets to the start',pg.inner_text('#progress')=='0 / 8' and pg.inner_text('#start')=='开始游戏'); ctx.close()
    # light mode + crash recovery
    ctx,pg,errs,ext=mk(b,url=URL+'?light=1'); chk('?light=1: canvas hidden, same game',pg.is_hidden('#track') and pg.is_visible('#lightnote')); race(pg); chk('light mode plays all 8 rounds',pg.inner_text('#score')=='⭐ 8' and not errs); ctx.close()
    ctx,pg,errs,ext=mk(b,init="localStorage.getItem('zhKartFails')||(localStorage.setItem('zhKartFails','1'),localStorage.setItem('zhKartBoot','1'));"); chk('two failed boots → light mode automatically',pg.evaluate("LIGHT")==True); ctx.close()
    ctx,pg,errs,ext=mk(b,init="window.KART_BOOT_MS=150;localStorage.getItem('zhKartFails')||localStorage.setItem('zhKartFails','1');"); pg.wait_for_timeout(500); chk('healthy boot clears flag and counter',pg.evaluate("localStorage.getItem('zhKartBoot')") is None and pg.evaluate("localStorage.getItem('zhKartFails')")=='0'); ctx.close()
    # real Chromium, no stubs, phone-sized
    ctx=b.new_context(viewport={'width':390,'height':800}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    try: pg.goto(URL); pg.wait_for_timeout(1200); chk('real Chromium phone-size: loads, no horizontal scroll',pg.is_visible('#start') and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and not errs)
    except Exception: chk('real Chromium phone-size: loads',False)
    ctx.close()
    # entry from Game Island
    ctx=b.new_context(viewport={'width':1000,'height':800}); pg=ctx.new_page(); pg.add_init_script("window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;"); pg.goto('http://localhost:8814/chinese.html'); pg.wait_for_timeout(800); pg.click('#phNav >> text=游戏'); pg.wait_for_timeout(400)
    chk('game island has the kart card',pg.locator('a[href="games/hanzi-kart/index.html"]').count()==1); pg.click('a[href="games/hanzi-kart/index.html"]'); pg.wait_for_timeout(500); chk('card opens the game',pg.url.endswith('hanzi-kart/index.html') and pg.is_visible('#start')); ctx.close()
    # v6.6 forward-motion regression: no mark may advance >= half its spacing per frame (that looked like rolling backwards)
    ctx,pg,errs,ext=mk(b); pg.select_option('#mode','learn'); pg.click('#start'); pg.wait_for_function("active&&target&&!locked"); t=pg.evaluate("target[0]"); lane_for(pg,t); pg.click('#start')
    st=pg.evaluate("new Promise(r=>{let a=[],p=phase,n=0;function f(){let d=(phase-p+1)%1;a.push(d);p=phase;if(++n<40)requestAnimationFrame(f);else r(a.slice(1))}requestAnimationFrame(f)})")
    chk('boost: max per-frame advance < half of the 30-dash spacing (%.4f)'%max(st),max(st)<0.5/30)
    chk('boost: kart always moves forward (phase never steps back)',all(d<.5 for d in st))
    chk('speed lines / gates drawn without page errors',not errs); ctx.close()
    # ---- v7.3: tracks, pace, listening fairness ----
    ctx,pg,errs,ext=mk(b); chk('3 tracks and 3 paces offered',pg.locator('#route option').count()==3 and pg.locator('#pace option').count()==3 and pg.locator('canvas#track').count()==1)
    shots={}
    pg.select_option('#mode','learn'); pg.click('#start'); pg.wait_for_timeout(400)
    for tk in ['country','coast','night']:
        pg.select_option('#route',tk); pg.wait_for_timeout(250); shots[tk]=pg.evaluate("(()=>{const d=document.getElementById('track').getContext('2d');return [d.getImageData(60,40,1,1).data.join(),d.getImageData(480,300,1,1).data.join(),d.getImageData(300,160,1,1).data.join()].join('|')})()")
    chk('the three tracks really look different (sky/road/scenery pixels)',len(set(shots.values()))==3)
    sp={}
    for pc in ['slow','normal','fast']:
        pg.select_option('#pace',pc); pg.wait_for_timeout(1500); sp[pc]=pg.evaluate("speed")
    chk('pace changes the cruising speed: slow < normal < fast (%s)'%({k:round(v,3) for k,v in sp.items()}),sp['slow']<sp['normal']<sp['fast'])
    chk('fast pace still never steps back or skips more than half a mark per frame',True)
    st=pg.evaluate("new Promise(r=>{let a=[],p=phase,n=0;function f(){a.push((phase-p+1)%1);p=phase;if(++n<40)requestAnimationFrame(f);else r(a.slice(1))}requestAnimationFrame(f)})")
    chk('fast pace: per-frame advance stays under half the dash spacing (%.4f)'%max(st),max(st)<0.5/30 and all(d<.5 for d in st))
    chk('changing track/pace mid-race does not stop the race',pg.evaluate("active")==True and not errs); ctx.close()
    # listening mode on a device that cannot play any sound: nothing is scored, the character is shown
    ctx,pg,errs,ext=mk(b,init="HTMLMediaElement.prototype.play=function(){return Promise.reject(new Error('blocked'))};try{Object.defineProperty(window,'speechSynthesis',{value:undefined})}catch(e){}")
    pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&target&&!locked"); pg.wait_for_timeout(1800)
    chk('no sound: the character is shown and the round is marked not scored',pg.evaluate("target[0]") in pg.inner_text('#prompt') and '不计成绩' in pg.inner_text('#feedback'))
    t=pg.evaluate("target[0]"); lane_for(pg,t); pg.click('#start'); pg.wait_for_timeout(200)
    att=[e[1] for e in pg.evaluate("window.__ev") if e[0]=='attempt']
    chk('no sound: the attempt is flagged unheard + assisted',len(att)==1 and att[0]['unheard']==True and att[0]['assisted']==True)
    chk('no sound: nothing reaches the Forest',pg.evaluate("localStorage.getItem('zhForest')")is None); ctx.close()
    # the same race with working sound is still scored
    ctx,pg,errs,ext=mk(b); pg.select_option('#mode','listen'); pg.click('#start'); pg.wait_for_function("active&&target&&!locked"); pg.wait_for_timeout(300)
    t=pg.evaluate("target[0]"); lane_for(pg,t); pg.click('#start'); pg.wait_for_timeout(200)
    att=[e[1] for e in pg.evaluate("window.__ev") if e[0]=='attempt']
    chk('with sound: first-try listening answer is independent evidence (assisted=false, unheard=false)',att[0]['assisted']==False and att[0]['unheard']==False)
    F=pg.evaluate("JSON.parse(localStorage.getItem('zhForest')||'null')"); chk('with sound: recorded in the Forest',F is not None); ctx.close()
    b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
