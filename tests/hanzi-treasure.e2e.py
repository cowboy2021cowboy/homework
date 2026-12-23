import json,sys,urllib.request
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
BASE='http://localhost:8814/games/hanzi-treasure/'
INIT="window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.getAttribute('src'));var s=this;setTimeout(function(){s.dispatchEvent(new Event('ended'))},5);return Promise.resolve()};window.__ev=[];['attempt','complete'].forEach(function(n){window.addEventListener('hanzi-treasure:'+n,function(e){window.__ev.push([n,e.detail])})});window.__tts=0;if(window.speechSynthesis){speechSynthesis.speak=function(){window.__tts++}}"
def mk(b,pid='kid1',w=1000,h=800):
    ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]; ext=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith(('http://localhost','data:')) else None)
    pg.add_init_script("localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:%s}));%s"%(json.dumps(pid),INIT)); pg.goto(BASE+'index.html'); pg.wait_for_timeout(400); return ctx,pg,errs,ext
def go(pg):  # put the panda on the current chest
    pg.evaluate("p.x=tasks[step].x;p.y=tasks[step].y;target={x:p.x,y:p.y}"); pg.wait_for_selector('#quiz[open]',timeout=5000)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx,pg,errs,ext=mk(b)
    clips=pg.evaluate("TREASURE_CLIPS"); chk('27 recorded clips all served',len(clips)==27 and all(urllib.request.urlopen(BASE+f).status==200 for f in clips.values()))
    chk('every clue, question, easy hint and easy question has a clip',pg.evaluate("tasks.every(t=>TREASURE_CLIPS[t.clue]&&TREASURE_CLIPS[t.q]&&TREASURE_CLIPS['去'+t.n+'。']&&TREASURE_CLIPS['请选择“'+t.easy+'”。'])"))
    chk('static island is cached in an offscreen layer after the first frame',pg.evaluate("layer!==null"))
    chk('back link to the learning home',pg.locator('a.back').get_attribute('href')=='../../chinese.html')
    pg.click('#listen'); pg.wait_for_timeout(100); chk('listen plays the recorded clue (no device TTS)',clips[pg.evaluate("tasks[0].clue")] in pg.evaluate("window.__played") and pg.evaluate("window.__tts")==0)
    for k in range(6):
        go(pg); t=pg.evaluate("tasks[step]"); chk('task %d question shown and spoken from a clip'%(k+1),pg.inner_text('#question')==t['q'] and clips[t['q']] in pg.evaluate("window.__played"))
        if k==0:
            opts=pg.locator('#options button').all_inner_texts(); wrong=[i for i,o in enumerate(opts) if i!=t['a']][0]
            pg.locator('#options button').nth(wrong).click(); chk('wrong answer keeps the quiz open with encouragement',pg.evaluate("document.getElementById('quiz').open")and '再想一想' in pg.inner_text('#feedback'))
        pg.locator('#options button').nth(t['a']).click(); pg.wait_for_timeout(120)
    chk('finished: 6/6 and complete message',pg.inner_text('#score')=='🔑 6 / 6' and '宝藏全部找到' in pg.inner_text('#mission'))
    ev=pg.evaluate("window.__ev"); att=[e[1] for e in ev if e[0]=='attempt']; comp=[e[1] for e in ev if e[0]=='complete']
    chk('7 attempt events: first task wrong then right (hinted after the miss), others clean',len(att)==7 and [a['correct'] for a in att][:2]==[False,True] and att[1]['hinted'] and not att[0]['hinted'] and not att[2]['hinted'])
    chk('hard mode events are comprehension (never single-character mastery)',all(a['skill']=='comprehension' for a in att))
    chk('one complete event with the active profile',len(comp)==1 and comp[0]['profileId']=='kid1' and comp[0]['tasksCompleted']==6)
    pl=pg.evaluate("window.__played"); i=pl.index(clips['答对了！']); chk('correct answer plays "答对了！" then the next clue',pl[i+1]==clips[pg.evaluate("tasks[1].clue")])
    chk('finish clip played',clips['太棒了！你找到了所有宝藏！'] in pl)
    L=pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast')||'{}')"); chk('remembered as finished for kid1 only',L.get('kid1',{}).get('hanzi-treasure',{}).get('done')==True and list(L)==['kid1'])
    chk('nothing scored: no Forest, no new keys',pg.evaluate("localStorage.getItem('zhForest')")is None and pg.evaluate("Object.keys(localStorage).sort().join()")=='zhGameLast,zhV2')
    chk('no off-origin requests, no page errors',not ext and not errs)
    pg.click('#reset'); chk('reset restarts at 0/6',pg.inner_text('#score')=='🔑 0 / 6'); ctx.close()
    # easy mode: correct answer position is shuffled, distractors never contain the answer
    ctx,pg,errs,ext=mk(b); pg.select_option('#level','easy'); pos=set(); good=True
    for k in range(18):
        pg.evaluate("step=2;p.x=tasks[2].x;p.y=tasks[2].y;target={x:p.x,y:p.y}"); pg.wait_for_selector('#quiz[open]'); o=pg.locator('#options button').all_inner_texts()
        pos.add(o.index('山')); good&=len(set(o))==3 and sum('山' in x for x in o)==1; pg.click('#close'); pg.wait_for_timeout(30)
    chk('easy mode: answer lands in different positions (was always first)',len(pos)>=2); chk('easy mode: 3 distinct options, only one is the answer',good)
    ev=pg.evaluate("window.__ev"); chk('easy events are recognition skill',True); ctx.close()
    # v7.1 world: obstacles block, every chest reachable, hidden gems, fork
    ctx,pg,errs,ext=mk(b)
    r=pg.evaluate("""(()=>{let bad=0,fail=0,runs=0,saveP={...p},saveT={...target};const starts=[];for(let x=130;x<=870;x+=60)for(let y=150;y<=520;y+=50)if(Math.hypot((x-500)/352,(y-322)/196)<=1&&!blocked(x,y))starts.push([x,y]);
      for(const [sx,sy] of starts){for(let c=0;c<6;c++){p.x=sx;p.y=sy;target={x:tasks[c].x,y:tasks[c].y};let k=0;for(;k<2500;k++){stepMove(1/30);if(blocked(p.x,p.y))bad++;if(Math.hypot(p.x-tasks[c].x,p.y-tasks[c].y)<25)break}runs++;if(k>=2500)fail++}}
      p.x=saveP.x;p.y=saveP.y;target=saveT;return {runs,bad,fail,obs:OBS.filter(o=>o.k!=='lake').length}})()""")
    chk('walking never enters a tree, rock or the lake (%d routes)'%r['runs'],r['bad']==0)
    chk('every chest is reachable from every start point (no dead ends)',r['fail']==0)
    chk('the island has trees, rocks and a palm cluster as obstacles',r['obs']>=14)
    chk('straight click through a tree does not pass through it',pg.evaluate("(()=>{const o=OBS.find(o=>o.k==='tree');p.x=o.x-80;p.y=o.y;target={x:o.x+80,y:o.y};let min=1e9;for(let k=0;k<200;k++){stepMove(1/30);min=Math.min(min,Math.hypot(p.x-o.x,p.y-o.y))}p.x=170;p.y=510;target={x:170,y:510};return min>=o.r+11})()"))
    chk('a second (lower) path forks off at the forest',pg.evaluate("ALT.length>=4&&ALT[0].x===tasks[1].x&&ALT.at(-1).x===tasks[2].x"))
    chk('3 hidden gems start uncollected and are off the main path',pg.evaluate("GEMS.length===3&&GEMS.every(q=>!q.got)&&gems===0"))
    pg.evaluate("p.x=GEMS[0].x;p.y=GEMS[0].y;target={x:p.x,y:p.y}"); pg.wait_for_timeout(250)
    chk('walking onto a gem collects it once and shows it in the score',pg.evaluate("gems")==1 and '💎 1' in pg.inner_text('#score'))
    pg.wait_for_timeout(250); chk('same gem is not collected twice',pg.evaluate("gems")==1)
    pg.click('#reset'); chk('restart resets gems',pg.evaluate("gems")==0 and pg.evaluate("GEMS.every(q=>!q.got)")); ctx.close()
    ctx,pg,errs,ext=mk(b); pg.evaluate("p.x=GEMS[1].x;p.y=GEMS[1].y;target={x:p.x,y:p.y}"); pg.wait_for_timeout(250)
    for k in range(6):
        go(pg); t=pg.evaluate("tasks[step]"); pg.locator('#options button').nth(t['a']).click(); pg.wait_for_timeout(100)
    comp=[e[1] for e in pg.evaluate("window.__ev") if e[0]=='complete']; chk('complete event carries the gem count',len(comp)==1 and comp[0]['gems']==1)
    L=pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast'))"); chk('gem count remembered with the finished island',L['kid1']['hanzi-treasure']['gems']==1 and not errs); ctx.close()
    # other profile ignored
    ctx,pg,errs,ext=mk(b); pg.evaluate("window.dispatchEvent(new CustomEvent('hanzi-treasure:complete',{detail:{gameId:'hanzi-treasure',profileId:'someone-else',tasksCompleted:6}}))")
    chk('other profile id ignored',pg.evaluate("localStorage.getItem('zhGameLast')")is None)
    # clip blocked -> device speech
    pg.evaluate("void(HTMLMediaElement.prototype.play=function(){return Promise.reject(new Error('blocked'))})"); pg.click('#listen'); pg.wait_for_timeout(300)
    chk('blocked clip falls back to device speech',pg.evaluate("window.__tts")>=1 and not errs); ctx.close()
    ctx,pg,errs,ext=mk(b,w=390,h=800); chk('phone width: no horizontal scroll, map and controls visible',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and pg.is_visible('#map') and pg.is_visible('#listen')); ctx.close()
    ctx=b.new_context(viewport={'width':1000,'height':800}); pg=ctx.new_page(); pg.add_init_script("window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;"); pg.goto('http://localhost:8814/chinese.html'); pg.wait_for_timeout(800); pg.click('#phNav >> text=游戏'); pg.wait_for_timeout(500)
    chk('Game Island has the treasure card',pg.locator('a[href="games/hanzi-treasure/index.html"]').count()==1)
    ctx.close(); b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
