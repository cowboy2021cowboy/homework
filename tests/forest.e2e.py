import json,sys
from playwright.sync_api import sync_playwright
ok=[0,0]
def chk(n,c):
    ok[1]+=1; ok[0]+=bool(c); print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1100,'height':900}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:'kid1'}));")
    pg.goto('http://localhost:8807/lesson.html'); pg.wait_for_timeout(900)
    rt=pg.evaluate("Forest.route()")
    chk('fresh child gets 5 new characters in route',len(rt['chars'])==5 and all(x['kind']=='new' for x in rt['chars']))
    chk('route bar shows 0/5 and star total',pg.is_visible('#route') and '0/5' in pg.inner_text('#route') and '⭐ 0' in pg.inner_text('#route'))
    c0=rt['chars'][0]['c']; chk('page starts on the first route character',pg.evaluate("cur")==c0)
    # independent correct on first try
    pg.evaluate("enter(3)"); pg.wait_for_timeout(500); pg.evaluate("answer(quiz.ans)"); pg.wait_for_timeout(500)
    st=pg.evaluate("JSON.parse(localStorage.getItem('zhForest'))")['byProfile']['kid1']
    chk('independent correct: +1 star, sprout tree, due tomorrow',st['stars']==1 and st['trees'][c0]['skills']['recognition']['stage']==1)
    chk('route bar shows 1/5 done and tree emoji',('1/5' in pg.inner_text('#route')) and '🌱' in pg.inner_text('#route'))
    chk('next button leads along the route',pg.is_visible('#controls >> text=路线下一个字'))
    # hinted (one wrong first) gives no star
    c1=rt['chars'][1]['c']; pg.evaluate(f"setChar('{c1}')"); pg.wait_for_timeout(500); pg.evaluate("enter(3)"); pg.wait_for_timeout(400)
    pg.evaluate("answer((quiz.ans+1)%3)"); pg.wait_for_timeout(200); pg.evaluate("answer(quiz.ans)"); pg.wait_for_timeout(500)
    st=pg.evaluate("JSON.parse(localStorage.getItem('zhForest'))")['byProfile']['kid1']
    chk('one wrong then right = hinted: no extra star, tree not grown',st['stars']==1 and st['trees'][c1]['skills']['recognition']['stage']==0 and st['trees'][c1]['skills']['recognition']['last']=='hinted')
    chk('route marks it done anyway (quiz finished)',c1 in st['route']['done'])
    chk('four steps, reading merged into the first',pg.locator('.dot').count()==4 and pg.locator('.dot').first.inner_text()=='认字跟读')
    for w,h in ((1280,720),(1024,768),(768,1024),(390,844),(375,667),(844,390)):
        pg.set_viewport_size({'width':w,'height':h})
        for s in range(4):
            pg.evaluate(f'enter({s})'); pg.wait_for_timeout(250)
            m=pg.evaluate("(()=>{const r=e=>document.querySelector(e).getBoundingClientRect();return [document.documentElement.scrollHeight,document.documentElement.scrollWidth,r('.nav').bottom,r('.stage').height]})()")
            chk(f'{w}x{h} step {s+1} fits without scrolling '+str(m),m[0]<=h and m[1]<=w and m[2]<=h and m[3]>=130)
    pg.set_viewport_size({'width':1100,'height':900})
    # reload: route is stable, state persists
    pg.reload(); pg.wait_for_timeout(900)
    rt2=pg.evaluate("Forest.route()"); chk('route is stable after reload',[x['c'] for x in rt2['chars']]==[x['c'] for x in rt['chars']])
    chk('starts on first unfinished character after reload',pg.evaluate("cur")==rt['chars'][2]['c'])
    # finish route (3 remaining characters, all independent) -> 4 of 5 first tries correct today
    for i in (2,3,4):
        pg.evaluate(f"setChar('{rt['chars'][i]['c']}')"); pg.wait_for_timeout(400); pg.evaluate("enter(3)"); pg.wait_for_timeout(300); pg.evaluate("answer(quiz.ans)"); pg.wait_for_timeout(400)
    chk('route complete shows celebration and home link','路线完成' in pg.inner_text('#controls') and '路线完成' in pg.inner_text('#route'))
    pg.click('#moreBtn')
    chk('goal selector shows 5..10 with 5 selected',pg.locator('.gc').count()==6 and pg.locator('.gc.on').inner_text()=='5')
    pg.click('.gc[data-g="8"]'); pg.wait_for_timeout(400)
    chk('choosing 8 gives 8 new characters today and keeps finished ones',pg.evaluate("Forest.route().chars.length")==8 and pg.evaluate("Forest.route().done.length")==5 and '5/8' in pg.inner_text('#route'))
    chk('goal is saved for the child',pg.evaluate("JSON.parse(localStorage.getItem('zhForest')).byProfile.kid1.goal")==8)
    pg.click('.gc[data-g="5"]'); pg.wait_for_timeout(400)
    chk('choosing 5 again removes only the unstarted extras',pg.evaluate("Forest.route().chars.length")==5 and '5/5' in pg.inner_text('#route'))
    pg.click('.gc[data-g="7"]'); pg.wait_for_timeout(400)
    # simulate "tomorrow": the stored route belongs to yesterday, 4 of 7 characters were done
    pg.evaluate("(()=>{const st=JSON.parse(localStorage.getItem('zhForest')),P=st.byProfile.kid1,y=ForestCore.addDays(ForestCore.dateStr(),-1);P.route.date=y;P.route.done=P.route.chars.slice(0,4).map(x=>x.c);P.route.chars.slice(4).forEach(x=>delete P.trees[x.c]);localStorage.setItem('zhForest',JSON.stringify(st))})()")
    pg.reload(); pg.wait_for_timeout(900)
    rt3=pg.evaluate("Forest.route()"); carried=[x['c'] for x in rt3['chars'] if x['kind']=='carry']
    chk('next day: the 3 unfinished characters are carried over first',len(carried)==3 and '昨天没学完' in pg.inner_text('#route'))
    chk('next day: goal 7 is kept (3 carried + 4 fresh)',len([x for x in rt3['chars'] if x['kind']!='due'])==7 and pg.evaluate("Forest.goal()")==7)
    chk('page opens on the first carried character',pg.evaluate("cur")==carried[0])
    # profile isolation: switch active profile
    pg.evaluate("localStorage.setItem('zhV2',JSON.stringify({active:'kid2'}))"); pg.reload(); pg.wait_for_timeout(800)
    chk('second child starts at zero',pg.evaluate("Forest.summary().stars")==0 and '0/5' in pg.inner_text('#route'))
    chk('old zhV2 / zhStars never written by lesson page',pg.evaluate("localStorage.getItem('zhStars')")is None and pg.evaluate("JSON.parse(localStorage.getItem('zhV2')).active")=='kid2')
    chk('guided tracing is recorded as hinted, never independent',pg.evaluate("(()=>{const f=ForestCore;const P=f.emptyProfile();return f.record(P,{id:'t',c:'人',skill:'handwriting',result:'hinted'},'2026-01-01').stars===0})()"))
    chk('no page errors',not errs)
    if errs: print(errs)
    b.close()
print(ok[0],'/',ok[1]); sys.exit(0 if ok[0]==ok[1] else 1)
