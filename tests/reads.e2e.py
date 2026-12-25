# how many times a book was read: counted per child, shown on the cover, recovered from older readings, kept by the family sync
import json,sys
from playwright.sync_api import sync_playwright
ok=[0,0]
def chk(n,c): ok[1]+=1; ok[0]+=bool(c); print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_context(viewport={'width':800,'height':900}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    ev=[{'id':'e%d'%n,'profile':'kid1','book':'my-day','skill':'story_completion','t':1} for n in range(2)]
    pg.add_init_script("if(!localStorage.zhV2){localStorage.zhV2=JSON.stringify({active:'kid1'});localStorage.zhBookEvidence=JSON.stringify({schema:1,events:%s});localStorage.zhBookResume=JSON.stringify({schema:1,byProfile:{kid1:{'my-day':{page:7,runs:2,updated:5}}}})}"%json.dumps(ev))
    U='http://localhost:8807/huaben.html'; pg.goto(U); pg.wait_for_selector('.bk-card'); card=lambda:pg.locator('.bk-card',has_text='我的一天').locator('.bk-reads')
    chk('two old readings are recovered',card().inner_text().startswith('读过 2 遍'))
    chk('the summary counts books and readings','读完 1 本书，一共 2 遍' in pg.inner_text('.bk-sum'))
    pg.locator('.bk-card',has_text='我的一天').click(); pg.wait_for_timeout(500)
    def finish():
        for _ in range(80):
            if pg.locator('text=再读一遍 Read again').count(): return True
            if pg.locator('text=问答 ▶').count(): pg.click('text=问答 ▶')
            else: pg.evaluate("(()=>{const o=[...document.querySelectorAll('.bk-root button')].filter(b=>!b.disabled&&!/书架|🔊|再听|拼音|English/.test(b.textContent)&&b.offsetParent);window.__n=(window.__n||0)+1;if(o.length)o[window.__n%o.length].click()})()")
            pg.wait_for_timeout(150)
        return False
    done=finish(); chk('the book can be finished',done)
    chk('the last page says this was reading 3','读完 3 遍' in pg.inner_text('.bk-reads')); pg.click('text=← 书架'); pg.wait_for_selector('.bk-card'); chk('the cover says 3',card().inner_text().startswith('读过 3 遍'))
    pg.goto('http://localhost:8807/chinese.html'); pg.wait_for_timeout(500)
    m=pg.evaluate("mergeBookResume({schema:1,byProfile:{k:{a:{page:0,runs:1,reads:4,updated:1}}}},{byProfile:{k:{a:{page:3,runs:1,reads:2,updated:9},b:{page:0,runs:1,updated:1}}}}).byProfile.k"); chk('sync keeps the higher count and the newer page',m['a']['reads']==4 and m['a']['page']==3 and 'b' in m)
    chk('no page errors '+str(errs[:1]),not errs); b.close()
print(ok[0],'/',ok[1]); sys.exit(0 if ok[0]==ok[1] else 1)
