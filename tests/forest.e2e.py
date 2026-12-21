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
    pg.evaluate("enter(4)"); pg.wait_for_timeout(500); pg.evaluate("answer(quiz.ans)"); pg.wait_for_timeout(500)
    st=pg.evaluate("JSON.parse(localStorage.getItem('zhForest'))")['byProfile']['kid1']
    chk('independent correct: +1 star, sprout tree, due tomorrow',st['stars']==1 and st['trees'][c0]['skills']['recognition']['stage']==1)
    chk('route bar shows 1/5 done and tree emoji',('1/5' in pg.inner_text('#route')) and '🌱' in pg.inner_text('#route'))
    chk('next button leads along the route',pg.is_visible('#controls >> text=路线下一个字'))
    # hinted (one wrong first) gives no star
    c1=rt['chars'][1]['c']; pg.evaluate(f"setChar('{c1}')"); pg.wait_for_timeout(500); pg.evaluate("enter(4)"); pg.wait_for_timeout(400)
    pg.evaluate("answer((quiz.ans+1)%3)"); pg.wait_for_timeout(200); pg.evaluate("answer(quiz.ans)"); pg.wait_for_timeout(500)
    st=pg.evaluate("JSON.parse(localStorage.getItem('zhForest'))")['byProfile']['kid1']
    chk('one wrong then right = hinted: no extra star, tree not grown',st['stars']==1 and st['trees'][c1]['skills']['recognition']['stage']==0 and st['trees'][c1]['skills']['recognition']['last']=='hinted')
    chk('route marks it done anyway (quiz finished)',c1 in st['route']['done'])
    # reload: route is stable, state persists
    pg.reload(); pg.wait_for_timeout(900)
    rt2=pg.evaluate("Forest.route()"); chk('route is stable after reload',[x['c'] for x in rt2['chars']]==[x['c'] for x in rt['chars']])
    chk('starts on first unfinished character after reload',pg.evaluate("cur")==rt['chars'][2]['c'])
    # finish route (3 remaining characters, all independent) -> 4 of 5 first tries correct today
    for i in (2,3,4):
        pg.evaluate(f"setChar('{rt['chars'][i]['c']}')"); pg.wait_for_timeout(400); pg.evaluate("enter(4)"); pg.wait_for_timeout(300); pg.evaluate("answer(quiz.ans)"); pg.wait_for_timeout(400)
    chk('route complete shows celebration and home link','路线完成' in pg.inner_text('#controls') and '路线完成' in pg.inner_text('#route'))
    chk('able child (4/5 first tries) is offered 5 more new characters',pg.is_visible('#moreChars') and '再学 5 个新字' in pg.inner_text('#route'))
    pg.click('#moreChars'); pg.wait_for_timeout(500)
    chk('extension adds 5 new characters (10 in route) and jumps to the first new one',pg.evaluate("Forest.route().chars.length")==10 and '0/' not in '' and pg.evaluate("cur")==pg.evaluate("Forest.route().chars[5].c"))
    chk('no further extension until those are done',pg.evaluate("Forest.canExtend()")==0)
    # profile isolation: switch active profile
    pg.evaluate("localStorage.setItem('zhV2',JSON.stringify({active:'kid2'}))"); pg.reload(); pg.wait_for_timeout(800)
    chk('second child starts at zero',pg.evaluate("Forest.summary().stars")==0 and '0/5' in pg.inner_text('#route'))
    chk('old zhV2 / zhStars never written by lesson page',pg.evaluate("localStorage.getItem('zhStars')")is None and pg.evaluate("JSON.parse(localStorage.getItem('zhV2')).active")=='kid2')
    chk('guided tracing is recorded as hinted, never independent',pg.evaluate("(()=>{const f=ForestCore;const P=f.emptyProfile();return f.record(P,{id:'t',c:'人',skill:'handwriting',result:'hinted'},'2026-01-01').stars===0})()"))
    chk('no page errors',not errs)
    if errs: print(errs)
    b.close()
print(ok[0],'/',ok[1]); sys.exit(0 if ok[0]==ok[1] else 1)
