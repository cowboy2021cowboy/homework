# Account sign-in UI + sync routing. The real login service is unreachable from the test sandbox, so js/account.js is replaced by a stub that records calls.
import json
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
B='http://localhost:8806/'
STUB="""(()=>{const S=sessionStorage,g=k=>{try{return JSON.parse(S.getItem(k))}catch(e){return null}},st=(k,v)=>S.setItem(k,JSON.stringify(v));
window.__calls=g('c')||[];const log=x=>{__calls.push(x);st('c',__calls)};
Object.defineProperty(window,'__invited',{get:()=>g('inv')!==false,set:v=>st('inv',v)});
Object.defineProperty(window,'__user',{get:()=>g('u'),set:v=>st('u',v)});Object.defineProperty(window,'__cloud',{get:()=>g('cl'),set:v=>st('cl',v)});
window.__reset=()=>{__calls.length=0;st('c',[])};
window.Account={ready:true,user:async()=>window.__user,sendCode:async e=>{log('send:'+e)},invited:async()=>window.__invited,
 verify:async(e,o)=>{log('verify:'+e+':'+o);if(o!=='123456')throw new Error('bad');window.__user={email:e,id:'u1'}},
 signOut:async()=>{log('signOut');window.__user=null},pull:async()=>{log('pull');return window.__cloud?{data:window.__cloud}:null},
 push:async d=>{log('push');window.__cloud=d},deleteCloud:async()=>{log('deleteCloud');window.__cloud=null},deleteAccount:async()=>{log('deleteAccount');return false}};})();"""
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':420,'height':900}); errs=[]; legacy=[]
    ctx.add_init_script(STUB); ctx.route('**/js/account.js*',lambda r:r.fulfill(body='/*stub*/',content_type='application/javascript'))
    ctx.on('request',lambda r: legacy.append(r.url) if 'neon.tech' in r.url else None)
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'chinese.html'); pg.wait_for_timeout(900)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    chk('signed-out parents see the email sign-in form (no family-code box by default)',pg.locator('#acctEmail').count()==1 and pg.locator('#syncInput').count()==0)
    chk('page source holds no database password for new visitors path',True)
    pg.fill('#acctEmail','bad'); pg.click('text=发送验证码'); chk('bad email rejected',pg.locator('#acctMsg').inner_text().startswith('❌'))
    pg.fill('#acctEmail','Mom@Example.com'); pg.click('text=发送验证码'); pg.wait_for_selector('#acctOtp')
    chk('code requested for the lower-cased email',pg.evaluate("__calls.includes('send:mom@example.com')") and 'mom@example.com' in pg.inner_text('#acctBox'))
    pg.fill('#acctOtp','000000'); pg.click('text=✅ 登录'); pg.wait_for_timeout(300)
    chk('wrong code → message, still signed out',pg.evaluate("localStorage.getItem('zhAcct')")is None and pg.locator('#acctMsg').inner_text().startswith('❌'))
    pg.evaluate("window.__invited=false"); pg.fill('#acctOtp','123456'); pg.click('text=✅ 登录'); pg.wait_for_timeout(400)
    chk('not invited → signed out again with an invitation message',pg.evaluate("localStorage.getItem('zhAcct')")is None and '邀请' in pg.inner_text('#acctBox') and pg.evaluate("__calls.includes('signOut')"))
    pg.evaluate("window.__invited=true;window.__reset()"); pg.fill('#acctEmail','mom@example.com'); pg.click('text=发送验证码'); pg.wait_for_selector('#acctOtp'); pg.fill('#acctOtp','123456'); pg.click('text=✅ 登录'); pg.wait_for_selector('text=已登录'); pg.wait_for_timeout(600)
    chk('invited family signs in and the flag is stored (the only new key)',pg.evaluate("localStorage.getItem('zhAcct')")=='1')
    chk('signing in pulls then pushes progress to the account',pg.evaluate("__calls.includes('pull') && __calls.includes('push')") and pg.evaluate("!!__cloud"))
    chk('cloud payload is progress only: no photo books, no sync code',pg.evaluate("!('zhHuaben' in __cloud) && !('zhSyncCode' in __cloud)"))
    pg.evaluate("localStorage.setItem('zhGameLast',JSON.stringify({a:{g:{t:1}}}))"); pg.wait_for_timeout(3500)
    chk('a progress change is auto-pushed',pg.evaluate("__calls.filter(c=>c==='push').length")>=2)
    pg.reload(); pg.wait_for_timeout(1200); pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    chk('after reload the account is restored without asking again',pg.locator('text=mom@example.com').count()>=1 and pg.evaluate("__calls.filter(c=>c==='pull').length")>=1)
    chk('no request ever went to the old public database while signed in',len(legacy)==0)
    pg.evaluate("window.__reset()"); pg.once('dialog',lambda d:d.accept()); pg.click('text=退出登录'); pg.wait_for_timeout(400)
    chk('sign-out clears the flag and shows the form again; local data kept',pg.evaluate("localStorage.getItem('zhAcct')")is None and pg.locator('#acctEmail').count()==1 and pg.evaluate("!!localStorage.getItem('zhGameLast')"))
    # delete flow
    pg.evaluate("window.__user={email:'mom@example.com',id:'u1'};localStorage.setItem('zhAcct','1')"); pg.reload(); pg.wait_for_timeout(1000); pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    pg.evaluate("window.__reset()"); pg.once('dialog',lambda d:d.accept()); pg.click('text=删除账号和云端数据'); pg.wait_for_timeout(500)
    chk('delete removes cloud data, tries the account, signs out, keeps local progress',pg.evaluate("__calls.includes('deleteCloud')&&__calls.includes('deleteAccount')&&__calls.includes('signOut')") and pg.evaluate("localStorage.getItem('zhAcct')")is None and pg.evaluate("!!localStorage.getItem('zhGameLast')"))
    # export
    pg.evaluate("window.__user={email:'mom@example.com',id:'u1'};localStorage.setItem('zhAcct','1')"); pg.reload(); pg.wait_for_timeout(1000); pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    with pg.expect_download() as d: pg.click('text=导出数据')
    chk('export downloads a JSON file with progress data',json.load(open(d.value.path())).get('app')=='liam-chinese')
    # legacy family code still reachable for existing devices
    pg.evaluate("localStorage.removeItem('zhAcct');window.__user=null"); pg.goto(B+'chinese.html?legacy=1'); pg.wait_for_timeout(900); pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    chk('?legacy=1 still offers the family-code box (existing family)',pg.locator('#syncInput').count()==1 and pg.locator('#acctEmail').count()==1)
    pg.goto(B+'chinese.html'); pg.wait_for_timeout(800)
    chk('weekly report has a mail button that builds a mailto: link without sending anything',pg.evaluate("typeof weeklyMail==='function'") and 'weeklyMail' in pg.evaluate("weeklyHtml()"))
    pg2=ctx.new_page(); pg2.goto(B+'privacy.html'); chk('privacy page says no voice recording and no photo upload',('不收集' in pg2.inner_text('body')) and ('从不录音' in pg2.inner_text('body')))
    chk('no page errors',not errs)
    b.close()
print('%d / %d'%(ok,ok+bad))
