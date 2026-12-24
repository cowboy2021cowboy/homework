import json
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
B='http://localhost:8806/'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_context(viewport={'width':1100,'height':800}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'chinese.html'); pg.wait_for_timeout(800)
    pid=pg.evaluate("V2.active")
    h=pg.evaluate("v2WorldHtml(forestP(),ForestCore.dateStr())"); chk('card says Panda Park has not been played yet',('Panda Park' in h) and ('not been played' in h))
    pg.evaluate("""(pid)=>{const F=ForestCore,st=F.load(localStorage),P=F.profile(st,pid);F.record(P,{id:'z1',c:'山',skill:'listening',result:'correct'},F.dateStr());F.save(localStorage,st);
      localStorage.setItem('liam-world-v7:'+pid,JSON.stringify({version:2,wallet:9,earned:40,chars:['山','水'],ownOutfits:[0,2],ownHats:['none','cap'],toys:['duck'],food:{apple:2},ownCarColors:['#e5484d']}))}""",pid)
    h=pg.evaluate("v2WorldHtml(forestP(),ForestCore.dateStr())")
    chk('card lists today\'s practised character',('山' in h) and 'practised today' in h)
    chk('card shows wallet, total earned and wall size','🪙 9' in h and '>40<' in h and '>2<' in h)
    chk('card counts purchases (1 colour, 1 hat, 1 toy, 2 snacks, 1 paint)','1 colours, 1 hats, 1 toys, 2 snacks in the locker, 1 car paints' in h)
    chk('card is read-only: the world save is unchanged',json.loads(pg.evaluate("localStorage.getItem('liam-world-v7:'+V2.active)"))['wallet']==9)
    pg.evaluate("localStorage.setItem('liam-world-v7:'+V2.active,'{bad json')"); chk('a broken world save never breaks the dashboard','Panda Park' in pg.evaluate("v2WorldHtml(forestP(),ForestCore.dateStr())"))
    pg.evaluate("v2Unlocked=Date.now()+60000;v2Tab='dash';v2OpenParent()"); pg.wait_for_timeout(300); chk('the parent dashboard shows the Panda Park card','Panda Park' in pg.inner_text('#v2pBody'))
    chk('no page errors',not errs)
print(ok,'/',ok+bad); raise SystemExit(1 if bad else 0)
