import sys,json
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
B='http://localhost:8806/'
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1100,'height':800}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'chinese.html'); pg.wait_for_timeout(900)
    chk('student chip shows current name','Liam' in pg.inner_text('.ph-who'))
    chk('brand follows the name',"Liam's Adventure" in pg.inner_text('.ph-brand'))
    # give Liam some progress
    pg.evaluate("()=>{const F=ForestCore,st=F.load(localStorage),P=F.profile(st,V2.active);F.record(P,{id:'a1',c:'人',skill:'recognition',result:'correct'},F.dateStr());F.save(localStorage,st)}")
    liam=pg.evaluate("V2.active")
    pg.reload(); pg.wait_for_timeout(700); stars_l=pg.inner_text('.ph-stats span').strip()
    chk('Liam has a star',stars_l=='⭐ 1')
    pg.click('.ph-who'); pg.wait_for_timeout(200)
    chk('panel lists Liam (selected) and add form',pg.is_visible('#phPanel') and pg.locator('.ph-students button').count()==1 and pg.is_visible('.ph-addstu input'))
    pg.click('.ph-addstu button'); pg.wait_for_timeout(200)
    chk('empty name is rejected',pg.evaluate("Object.keys(V2.profiles).length")==1 and pg.is_visible('#phPanel'))
    pg.fill('.ph-addstu input','Anna'); pg.click('.ph-addstu button'); pg.wait_for_timeout(500)
    chk('Anna added and active',pg.evaluate("V2.profiles[V2.active].nickname")=='Anna' and 'Anna' in pg.inner_text('.ph-who'))
    chk('home greets Anna with a fresh start','Anna' in pg.inner_text('.ph-copy h1') and pg.inner_text('.ph-stats span').strip()=='⭐ 0')
    chk('Anna defaults age 5-6',pg.evaluate("V2.profiles[V2.active].ageBand")=='5-6')
    chk('choice persisted (zhV2.active)',json.loads(pg.evaluate("localStorage.getItem('zhV2')"))['active']==pg.evaluate("V2.active"))
    # lesson page uses Anna's forest, not Liam's
    pg.goto(B+'lesson.html'); pg.wait_for_timeout(900)
    chk('lesson page shows Anna route bar fresh (0 done)','0/' in pg.inner_text('#route'))
    pg.goto(B+'chinese.html'); pg.wait_for_timeout(700)
    pg.click('.ph-who'); pg.wait_for_timeout(200); chk('panel lists both',pg.locator('.ph-students button').count()==2)
    pg.locator('.ph-students button',has_text='Liam').click(); pg.wait_for_timeout(500)
    chk('switch back to Liam restores his stars','Liam' in pg.inner_text('.ph-who') and pg.inner_text('.ph-stats span').strip()==stars_l)
    F=pg.evaluate("JSON.parse(localStorage.getItem('zhForest')).byProfile")
    chk('forest data kept separately per student',liam in F and len(F)>=1 and F[liam]['trees'].get('人'))
    # cap at 6
    for i in range(5):
        pg.click('.ph-who'); pg.wait_for_timeout(100)
        if pg.locator('.ph-addstu input').count()==0: pg.keyboard.press('Escape'); break
        pg.fill('.ph-addstu input','S%d'%i); pg.click('.ph-addstu button'); pg.wait_for_timeout(250)
    chk('capped at 6 students',pg.evaluate("Object.keys(V2.profiles).length")==6)
    pg.click('.ph-who'); pg.wait_for_timeout(150); chk('no add form at 6',pg.locator('.ph-addstu').count()==0); pg.keyboard.press('Escape')
    # parent zone still lists them (rename/remove live there)
    chk('v2HomeSwitch rejects unknown id',pg.evaluate("v2HomeSwitch('nope')")==False)
    # stale cached chinese.html (no v2Home*) must not break new home.js
    chk('no page errors',not errs); ctx.close()
    ctx=b.new_context(viewport={'width':375,'height':700}); pg=ctx.new_page(); pg.goto(B+'chinese.html'); pg.wait_for_timeout(800)
    chk('mobile: chip >=44px and no horizontal scroll',pg.evaluate("document.querySelector('.ph-who').getBoundingClientRect().height>=44 && document.documentElement.scrollWidth<=innerWidth+1"))
    pg.screenshot(path='/home/claude/in/students_mobile.png',clip={'x':0,'y':0,'width':375,'height':200}); ctx.close()
    b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
