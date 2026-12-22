import json,sys,urllib.request
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
BASE='http://localhost:8814/cartoons/supermarket-v4/'
INIT="window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.getAttribute('src'));return Promise.resolve()};window.__ev=[];['attempt','complete'].forEach(function(n){window.addEventListener('liam-cartoon:'+n,function(e){window.__ev.push([n,e.detail])})});window.__tts=0;if(window.speechSynthesis){speechSynthesis.speak=function(){window.__tts++}}"
def mk(b,pid='kid1',w=1100,h=820,fresh=True):
    ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]; ext=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith(('http://localhost','data:','blob:')) else None)
    pg.add_init_script("localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:%s}));%s"%(json.dumps(pid),INIT)); pg.goto(BASE+'index.html'); pg.wait_for_timeout(300); return ctx,pg,errs,ext
def brute(pg):
    for k in range(6):
        if pg.evaluate("s.done"): return
        before=pg.inner_html('#task'); n=pg.locator('#task .choices button').count()
        if n==0: return
        pg.locator('#task .choices button').nth(k%n).click(); pg.wait_for_timeout(40)
        if pg.evaluate("s.done") or pg.inner_html('#task')!=before: return
def solve(pg):
    ch=pg.evaluate("s.ch")
    if ch in (3,4,5):
        pg.evaluate("Object.entries(target()).filter(([id])=>shoppingIds().includes(id)).forEach(([id,n])=>{for(let i=0;i<n;i++)add(id)})"); pg.wait_for_timeout(60); brute(pg)
    elif ch==7:
        if pg.evaluate("s.level")<3: pg.click('#buy')
        else: pg.click('#buy'); pg.click('#skip')
    elif ch==8:
        while pg.locator('#task .goods button').count(): pg.locator('#task .goods button').first.click()
        brute(pg)
    elif ch==9:
        for _ in range(12):
            if pg.evaluate("Object.keys(s.bag).every(id=>s.stored[id])") and pg.evaluate("s.done"): break
            brute(pg); pg.wait_for_timeout(30)
    else: brute(pg)
def story(pg,level):
    pg.click('[data-level="%d"]'%level); pg.wait_for_timeout(200)
    for c in range(10):
        assert pg.evaluate("s.ch")==c,(level,c)
        solve(pg); 
        if not pg.evaluate("s.done"): print('stuck at',level,c); return False
        pg.click('#next'); pg.wait_for_timeout(60)
    return True
with sync_playwright() as p:
    b=p.chromium.launch()
    for level in range(4):
        ctx,pg,errs,ext=mk(b); done=story(pg,level)
        ev=pg.evaluate("window.__ev"); att=[e[1] for e in ev if e[0]=='attempt']; comp=[e[1] for e in ev if e[0]=='complete']
        chk('level %d: all 10 chapters can be completed'%level,done)
        chk('level %d: exactly one complete event for kid1 with stars'%level,len(comp)==1 and comp[0]['profileId']=='kid1' and comp[0]['stars']>0 and comp[0]['branch'] in('buy','skip'))
        chk('level %d: attempts are meaning-skill, unique event ids, correct chapter/level'%level,all(a['skill']=='meaning' and a['level']==level for a in att) and len({a['eventId'] for a in att})==len(att) and {a['chapter'] for a in att}>=set(range(10)))
        if level==3:
            chk('level 3 (tight budget): buying chocolate is wrong, skipping is right',comp[0]['branch']=='skip' and any(a['word']=='预算' and a['correct']==False for a in att) and 'chocolate' not in pg.evaluate("s.bag"))
        else:
            chk('level %d: chocolate bought within budget'%level,comp[0]['branch']=='buy' and 'chocolate' in pg.evaluate("s.bag"))
        if level==2:
            L=pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast'))"); r=L['kid1']['panda-supermarket-v4']
            chk('saved under existing key zhGameLast for kid1 only, completed, no event log stored',list(L)==['kid1'] and r['completed']==True and 'events' not in r['save'])
            chk('no new storage keys, nothing scored in the Forest',pg.evaluate("Object.keys(localStorage).sort().join()")=='zhGameLast,zhV2' and pg.evaluate("localStorage.getItem('zhForest')")is None)
            chk('no off-origin requests, no page errors',not ext and not errs)
            played=pg.evaluate("window.__played"); chk('dialogue played from recorded clips, no device speech',len(played)>=10 and pg.evaluate("window.__tts")==0)
        ctx.close()
    # clips coverage
    ctx,pg,errs,ext=mk(b); clips=pg.evaluate("PANDA_CLIPS")
    chk('51 clips all served',len(clips)==51 and all(urllib.request.urlopen(BASE+f).status==200 for f in clips.values()))
    chk('every one of the 30 dialogue lines has a clip',pg.evaluate("CH.every(c=>c[1].every(l=>PANDA_CLIPS[l[1]]))"))
    chk('all 40 SVG assets are served',all(urllib.request.urlopen(BASE+'assets/%s.svg'%x).status==200 for x in pg.evaluate("[...GOODS.map(g=>g[0]),...Array.from({length:10},(_,i)=>'scene'+i)]")))
    # shuffle
    pg.click('[data-level="0"]'); pos=set()
    for k in range(25):
        pg.evaluate("render()"); t=pg.locator('#task .choices button').all_inner_texts(); pos.add(t.index('超市'))
    chk('answer position is shuffled (was always first at level 0)',len(pos)>=2)
    # hint -> hinted
    pg.evaluate("render()"); pg.click('#hint'); brute(pg); att=[e[1] for e in pg.evaluate("window.__ev") if e[0]=='attempt']
    chk('using the hint marks the attempt hinted',any(a['hinted'] for a in att))
    # persistence + resume (new run id keeps event ids unique)
    pg.evaluate("s.ch=4;s.done=false;s.bag={apple:1};save()"); pg.reload(); pg.wait_for_timeout(300); pg.click('#resume'); pg.wait_for_timeout(200)
    chk('reload + continue restores chapter, level and basket',pg.evaluate("s.ch===4&&s.level===0&&s.bag.apple===1")); 
    # free mode never saves
    before=pg.evaluate("localStorage.getItem('zhGameLast')"); pg.click('#free'); pg.wait_for_timeout(100)
    chk('free shopping offers 30 products',pg.locator('#task .goods button').count()==30)
    pg.locator('#task .goods button').nth(5).click(); pg.locator('#task .goods button').nth(7).click(); pg.wait_for_timeout(100)
    chk('free shopping does not change the saved story',pg.evaluate("localStorage.getItem('zhGameLast')")==before)
    pg.click('#story'); chk('back to story mode restores the chapter',pg.evaluate("s.mode==='story'&&s.ch===4&&s.bag.apple===1")); 
    with pg.expect_download() as d: pg.click('#export')
    chk('export gives a JSON file',d.value.suggested_filename.endswith('.json')); ctx.close()
    # profile separation
    ctx,pg,errs,ext=mk(b,pid='kid2'); pg.evaluate("localStorage.setItem('zhGameLast',JSON.stringify({kid1:{'panda-supermarket-v4':{save:{profile:'kid1',level:1,ch:6,line:0,bag:{},done:false,stars:3,events:[],mode:'story',scanned:{},paid:false,stored:{},scale:false,branch:'',hint:false,run:1}}}}))"); pg.reload(); pg.wait_for_timeout(300)
    pg.click('#resume'); pg.wait_for_timeout(200)
    chk('another student does not inherit kid1 progress (starts fresh)',pg.evaluate("s.profile==='kid2'&&s.ch===0")); pg.evaluate("save()")
    L=pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast'))"); chk('kid1 progress untouched by kid2',L['kid1']['panda-supermarket-v4']['save']['ch']==6 and 'kid2' in L); ctx.close()
    # clip blocked -> device speech
    ctx,pg,errs,ext=mk(b); pg.evaluate("void(HTMLMediaElement.prototype.play=function(){return Promise.reject(new Error('blocked'))})"); pg.click('[data-level="2"]'); pg.wait_for_timeout(300)
    chk('blocked clip falls back to device speech without errors',pg.evaluate("window.__tts")>=1 and not errs); ctx.close()
    # phone
    ctx,pg,errs,ext=mk(b,w=390,h=800); pg.click('[data-level="2"]'); pg.evaluate("s.ch=3;s.done=false;render()"); pg.wait_for_timeout(200)
    chk('phone: no horizontal scroll, goods are tap-sized',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and pg.evaluate("[...document.querySelectorAll('#task .goods button')].every(b=>b.getBoundingClientRect().height>=44)")); ctx.close()
    ctx=b.new_context(viewport={'width':1000,'height':800}); pg=ctx.new_page(); pg.add_init_script("window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;"); pg.goto('http://localhost:8814/chinese.html'); pg.wait_for_timeout(800)
    chk('video plan has the V4 card first',pg.locator('#vplan a[href="cartoons/supermarket-v4/index.html"]').count()==1); ctx.close(); b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
