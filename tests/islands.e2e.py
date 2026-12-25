# v9.5: every island keeps the child busy: a hear-and-find game, game houses, friends, six things to find, a daily task card
import json,sys
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']; U='http://localhost:8807/world/index.html?low=1'
INIT="HTMLMediaElement.prototype.play=function(){(window.__pl=window.__pl||[]).push(this.getAttribute('src'));return Promise.resolve()};if(!localStorage.getItem('zhV2'))localStorage.setItem('zhV2',JSON.stringify({active:'kid1'}));window.__at=[];addEventListener('liam-world:attempt',e=>__at.push(e.detail));"
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS); ctx=b.new_context(viewport={'width':900,'height':560}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(INIT); pg.goto(U); pg.wait_for_function('window.__world',timeout=60000); pg.evaluate("__world.loop.stop();void(__world.scene.render=()=>{})")
    A=pg.evaluate("Object.fromEntries(Object.entries(__world.arcade.houses).map(([k,a])=>[k,{i:a.island,d:a.door,u:a.url,img:a.img}]))"); chk('11 game houses, at least one on every island',len(A)==11 and {a['i'] for a in A.values()}=={'home','park','shops','candy','cars'})
    chk('every house has its own cover and page',all(pg.request.get('http://localhost:8807/home/assets/%s.webp'%a['img']).status==200 and pg.request.get('http://localhost:8807/world/'+a['u']).status==200 for a in A.values()))
    # nothing solid blocks a door, a friend, an item or the start circle
    chk('doors, items, friends and game circles are free of walls',pg.evaluate("""(()=>{const w=__world,bad=[];for(const id of ['park','shops','candy','cars','home']){w.iso.go(id);const P=w.tasks.points(id);for(const [n,x,z] of P)for(const s of w.phys.boxes)if(s.solid&&s.maxy>.6&&s.miny<1.5&&x>s.minx-.45&&x<s.maxx+.45&&z>s.minz-.45&&z<s.maxz+.45)bad.push(id+':'+n)}window.__bad=bad;return bad.length})()""")==0 or print(pg.evaluate('__bad')))
    for isl in ['home','park','shops','candy','cars']:
        pg.evaluate(f"__world.iso.go('{isl}')"); H=pg.evaluate("__world.hunt.info(__world.iso.cur)"); n0=len(pg.evaluate('__at')); w0=pg.evaluate('__world.st.wallet')
        pg.evaluate(f"__world.tp({H['x']},0,{H['z']+11+(10 if H.get('big') else 0)});__world.step(330);__world.tp({H['x']},0,{H['z']});__world.step(4)"); chk(isl+': the game starts in the circle',pg.evaluate('__world.hunt.active')==isl)
        for r in range(6):
            pg.wait_for_timeout(30)
            pg.evaluate("(()=>{const w=__world,h=w.hunt,k=h.token,pick=(c)=>{const t=h.toks().find(t=>c(t.ch));w.tp(t.x,0,t.z);w.step(2)};w.tp(%f,0,%f);w.step(3);if(%d)pick(c=>c!==k.target);w.tp(%f,0,%f);w.step(120);pick(c=>c===k.target);w.tp(%f,0,%f);w.step(100)})()"%(H['x'],H['z'],1 if r==2 else 0,H['x'],H['z'],H['x'],H['z']))
        at=pg.evaluate('__at')[n0:]; good=[a for a in at if a['correct'] and not a['assisted']]
        chk(isl+': 6 rounds, one wrong first answer is recorded once and its retry is assisted',len(at)==7 and len(good)==5 and sum(1 for a in at if not a['correct'])==1)
        chk(isl+': finished, paid, task ticked',pg.evaluate('__world.hunt.active') is None and pg.evaluate('__world.st.wallet')>w0 and 'hunt' in pg.evaluate(f"__world.st.tasks.done['{isl}']||[]"))
        pg.evaluate(f"(()=>{{const w=__world;for(const [n,x,z] of w.tasks.points('{isl}'))if(n==='item'||n==='friend'){{w.tp(x,0,z);w.step(3)}}}})()"); d=pg.evaluate(f"__world.st.tasks.done['{isl}']"); chk(isl+': six things found and both friends met','items' in d and 'friends' in d)
        g=[k for k in A if A[k]['i']==isl][0]; pg.evaluate(f"__world.tp(0,0,-1);__world.step(100);__world.tp({A[g]['d'][0]},0,{A[g]['d'][1]});__world.step(5)"); chk(isl+': the ring at the door asks',pg.is_visible('#gameAsk'))
        pg.click('#gaGo'); pg.wait_for_timeout(1200); chk(isl+': the game opens on top',pg.is_visible('#gameWin') and A[g]['u'].split('/')[-1].split('?')[0] in pg.evaluate("document.getElementById('gwF').contentWindow.location.href"))
        r=pg.evaluate("(()=>{const d=document.getElementById('gwF').contentWindow.document,a=[...d.querySelectorAll('a[href]')].find(a=>/(chinese|cinema)\\.html$/.test(a.href));if(a){a.click();return a.href}document.getElementById('gwX').click();return 'x'})()"); print(isl,g,r)
        pg.wait_for_timeout(300); chk(isl+': its back button returns to the park',not pg.is_visible('#gameWin') and 'world' in pg.url); pg.evaluate("__world.loop.stop()"); chk(isl+': game task ticked','game' in pg.evaluate(f"__world.st.tasks.done['{isl}']"))
    pg.evaluate("__world.iso.go('cars');__world.tasks.event('drive')"); chk('five tasks = a stamp',pg.evaluate("__world.tasks.stamp('cars')")==True); pg.evaluate("__world.tasks.open()"); chk('task card lists five tasks, all ticked',pg.locator('.tkRow.ok').count()==5); pg.click('#tkX')
    pg.evaluate("__world.travel.show()"); chk('travel map shows the stamp and the counts',pg.locator('.travelCard .st').all_inner_texts()[-1]=='🏅 完成'); pg.evaluate("__world.travel.hide()")
    pg.evaluate("__world.persist()"); S=pg.evaluate("localStorage.getItem('liam-world-v7:kid1')"); pg.reload(); pg.wait_for_function('window.__world',timeout=60000); pg.evaluate("__world.loop.stop()"); chk('tasks survive a reload',pg.evaluate("__world.tasks.count('cars')")==5)
    pg.evaluate("__world.st.tasks.d='2020-1-1';__world.step(2);__world.tasks.sync()"); chk('a new day brings new tasks',pg.evaluate("__world.tasks.count('cars')")==0)
    # mini game inside the main app: its menu button comes back too
    pg.evaluate("__world.arcade.play('bubbles')"); pg.wait_for_timeout(1500); f=pg.frame_locator('#gwF'); chk('bubble game opens directly',f.locator('#bubbles.active').count()==1); f.locator('#bubbles button.secondary').click(); pg.wait_for_timeout(300); chk('its menu button returns to the park',not pg.is_visible('#gameWin'))
    pg.evaluate("__world.arcade.play('jump')"); pg.wait_for_timeout(1500); chk('jump game is really running',pg.evaluate("document.getElementById('gwF').contentWindow.eval('!!(G&&G.running&&G.blocks.length)')")); pg.click('#gwX'); pg.wait_for_timeout(200)
    chk('no page errors '+str(errs[:2]),not errs); b.close()
print(ok,'/',ok+bad); sys.exit(1 if bad else 0)
