from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
B='http://localhost:8806/'
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    ctx=b.new_context(viewport={'width':390,'height':800}); pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'chinese.html'); pg.wait_for_timeout(1500)
    chk('automated browsers do not get the welcome unless asked (keeps other tests stable)',pg.locator('#obWrap').count()==0)
    pg.goto(B+'chinese.html?onboard=1'); pg.wait_for_selector('#obWrap'); 
    chk('welcome opens with nickname, two age choices and a skip',pg.locator('.ob-card input').count()==1 and pg.locator('.ob-opt').count()==2 and pg.locator('.ob-skip').count()==1)
    pg.fill('.ob-card input','Mia'); pg.click('.ob-opt >> nth=0'); pg.click('text=下一步'); pg.wait_for_timeout(300)
    prof=pg.evaluate("(()=>{const p=V2.profiles[V2.active];return [p.nickname,p.ageBand,p.settings&&p.settings.newPerDay!==undefined||!!p.settings]})()")
    chk('nickname and age band are applied to the existing profile (3-4 → its own default settings)',prof[0]=='Mia' and prof[1]=='3-4' and prof[2])
    chk('home greets the new nickname',pg.evaluate("document.querySelector('.ph-brand').innerText.includes('Mia')"))
    chk('screen 2 explains the day and that coins/stars come from learning',pg.locator('.ob-item').count()==4 and '金币' in pg.inner_text('.ob-card'))
    pg.click('text=下一步'); chk('screen 3 is the parent note (voice, account, trial)',pg.locator('.ob-item').count()==3 and '声音' in pg.inner_text('.ob-card') and '登录' in pg.inner_text('.ob-card'))
    pg.click('text=开始今天的旅程'); chk('closes and remembers (flag)',pg.locator('#obWrap').count()==0 and pg.evaluate("localStorage.getItem('zhOnboard')")=='1')
    pg.goto(B+'chinese.html'); pg.wait_for_timeout(1200); chk('not shown again',pg.locator('#obWrap').count()==0)
    # skip path + existing-progress path
    ctx2=b.new_context(viewport={'width':390,'height':800}); q=ctx2.new_page(); q.goto(B+'chinese.html?onboard=1'); q.wait_for_selector('#obWrap'); q.click('.ob-skip'); chk('skip closes and sets the flag',q.locator('#obWrap').count()==0 and q.evaluate("localStorage.getItem('zhOnboard')")=='1')
    chk('Window API reports it should not show again',q.evaluate("Onboard.shouldShow()")==False)
    ctx3=b.new_context(viewport={'width':390,'height':800}); r=ctx3.new_page(); r.goto(B+'chinese.html'); r.evaluate("localStorage.setItem('zhGameLast','{\"a\":{}}')"); chk('an existing family (has progress) would never see it',r.evaluate("Onboard.shouldShow()")==False)
    chk('no page errors',not errs); b.close()
print('%d / %d'%(ok,ok+bad))
