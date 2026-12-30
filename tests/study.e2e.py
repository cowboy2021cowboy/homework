# Study Center: daily review, words & sentences, writing hub, weekly report, new picture books. Needs a server on :8815 (see runall.sh).
import json,sys,os
from playwright.sync_api import sync_playwright
PORT=os.environ.get('STUDY_PORT','8815'); B='http://localhost:%s/'%PORT
ok=[0,0]
def chk(n,c): ok[1]+=1; ok[0]+=bool(c); print(('PASS ' if c else 'FAIL ')+n)
SEED="""localStorage.setItem('zhV2',JSON.stringify({active:'k'}));(function(){var d=new Date();d.setDate(d.getDate()-3);var f=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');var t={};'大小人口手山水火日月'.split('').forEach(function(c){t[c]={first:f,skills:{recognition:{n:2,ok:1,stage:1,due:f,last:'correct',days:[f]}}}});localStorage.setItem('zhForest',JSON.stringify({v:1,byProfile:{k:{trees:t,daily:{},route:null,ids:{},stars:0,goal:5}}}))})();"""
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    def page(url,seed=SEED):
        pg=b.new_page(viewport={'width':900,'height':900}); pg.on('pageerror',lambda e:errs.append(str(e)))
        if seed: pg.add_init_script(seed)
        pg.goto(B+url); pg.wait_for_timeout(500); return pg
    # --- review
    pg=page('study/review.html'); chk('review intro lists 8 characters, 10 are due',('今天复习 8 个字' in pg.inner_text('#intro')) and '10' in pg.inner_text('#intro'))
    keys0=set(pg.evaluate("Object.keys(localStorage)"))
    pg.click('#go'); wrong_once=False
    for i in range(8):
        pg.wait_for_timeout(250)
        idx=pg.evaluate("[...document.querySelectorAll('#opts button')].findIndex(b=>cur.type==='see'?b.textContent.includes(S.D[cur.c].en):b.textContent.trim()===cur.c)")
        if i==0:   # one wrong answer first: no star, recorded as incorrect
            w=1 if idx!=1 else 0; pg.locator('#opts button').nth(w).click(); pg.wait_for_timeout(150); chk('a wrong tap is shown and can be retried',pg.evaluate("document.querySelector('#opts button.no')!==null"))
        pg.locator('#opts button').nth(idx).click(); pg.wait_for_timeout(1250)
    chk('review ends with 7 of 8 right on the first try',('7 / 8' in pg.inner_text('#end')))
    f=pg.evaluate("JSON.parse(localStorage.getItem('zhForest')).byProfile.k"); chk('only independent first-try answers earn stars (7)',f['stars']==7)
    chk('review end screen links the missed character to its stroke page',pg.locator('#end a.cell[href*="lesson.html?c="][href$="&s=1"]').count()==1)
    chk('the missed character is marked incorrect so it returns tomorrow',any(t['skills'].get('recognition',{}).get('last')=='incorrect' or t['skills'].get('listening',{}).get('last')=='incorrect' for t in f['trees'].values()))
    chk('result stored in zhGameLast[pid][daily-review]',pg.evaluate("JSON.parse(localStorage.zhGameLast).k['daily-review'].n")==8)
    chk('review adds no new storage key except zhGameLast',set(pg.evaluate("Object.keys(localStorage)"))-keys0<={'zhGameLast'})
    pe=page('study/review.html',"localStorage.setItem('zhV2',JSON.stringify({active:'nobody'}))"); chk('new child is sent to the lesson player first',pe.locator('#intro a[href="../lesson.html"]').count()==1)
    # --- words
    for m,sel,mn in [('build','#stage .opts button',3),('cloze','#stage .opts button',3),('order','#pool button',1)]:
        w=page('study/words.html'); w.click('[data-m=%s]'%m); w.wait_for_timeout(300); chk('words: %s mode shows choices'%m,w.locator(sel).count()>=mn)
    w=page('study/words.html'); w.click('[data-m=build]')
    for r in range(8):
        w.wait_for_timeout(200); c=w.evaluate("deck[round]"); good=w.evaluate("(()=>{const c=deck[round];return [...document.querySelectorAll('#stage .opts button')].findIndex(b=>b.textContent.includes(c)&&S.D[c].w.some(x=>x[0]===b.textContent))})()")
        w.locator('#stage .opts button').nth(good).click(); w.wait_for_timeout(2000)
    chk('build mode: 8 rounds all correct first try',w.evaluate("ok")==8 and '8 / 8' in w.inner_text('#stage'))
    chk('words result goes to zhGameLast, not the Forest',w.evaluate("JSON.parse(localStorage.zhGameLast).k['word-house'].ok")==8 and w.evaluate("JSON.parse(localStorage.zhForest).byProfile.k.stars")==0)
    o=page('study/words.html'); o.click('[data-m=order]'); o.wait_for_timeout(300)
    chk('order mode (easy): short sentence of 2-4 words, first word already in place',o.evaluate("(()=>{const t=deck[round][0].filter(isW);return t.length>=2&&t.length<=4&&deck[round][0].join('').length<=10&&document.querySelectorAll('.slot.f').length===1})()"))
    o.evaluate("(()=>{const t=deck[round][0].filter(isW);const bad=[...document.querySelectorAll('#pool button')].find(b=>b.textContent.indexOf(t[1])!==0||false);window._t=t})()")
    wrongb=o.evaluate("(()=>{const t=window._t;const b=[...document.querySelectorAll('#pool button')].filter(b=>!b.textContent.startsWith(t[1]));if(!b.length)return 0;b[0].click();return 1})()")
    if wrongb: chk('a wrong word bounces back and is not placed',o.evaluate("document.querySelectorAll('.slot.f').length")==1 and o.evaluate("document.getElementById('msg').textContent.length>0"))
    o.evaluate("(()=>{const t=window._t;for(let k=1;k<t.length;k++){const b=[...document.querySelectorAll('#pool button')].find(b=>b.textContent.startsWith(t[k]));b.click()}})()"); o.wait_for_timeout(300)
    chk('order mode: finishing the sentence; a wrong tap means it does not count as first try',o.evaluate("ok")==(0 if wrongb else 1) and 'rgb(214, 245, 220)' in o.evaluate("document.querySelector('.slot').style.background"))
    o.click('#lvl'); o.wait_for_timeout(300); chk('"harder" switches to 4-6 word sentences with nothing pre-placed',o.evaluate("(()=>{const t=deck[round][0].filter(isW);return t.length>=4&&document.querySelectorAll('.slot.f').length===0})()"))
    c=page('study/words.html'); c.click('[data-m=cloze]'); c.wait_for_timeout(300)
    ans=c.evaluate("document.getElementById('bl').textContent"); c.locator('#stage .opts button',has_text=ans).first.click(); c.wait_for_timeout(300); chk('cloze: right word completes the sentence',c.evaluate("ok")==1)
    # --- write hub
    ls=page('lesson.html?c=大&s=1'); ls.wait_for_timeout(1200); chk('lesson player opens straight on the stroke-order stage (s=1)',ls.evaluate("stage")==1)
    # --- listen & speak station
    sp=page('study/speak.html'); chk('listen mode hides the text and offers 3 answers',sp.locator('#stage .opts button').count()==3 and sp.evaluate("document.getElementById('msg').textContent")=='')
    sp.evaluate("(()=>{const it=deck[round];const b=[...document.querySelectorAll('#stage .opts button')].find(b=>b.textContent===it.o[it.a]);b.click()})()"); sp.wait_for_timeout(300)
    chk('right answer first time (text never opened) counts, then explains',sp.evaluate("ok")==1 and '→' not in sp.inner_text('#msg') and len(sp.inner_text('#msg'))>6)
    sp.wait_for_timeout(3400); sp.click('#see'); sp.wait_for_timeout(200); sp.evaluate("(()=>{const it=deck[round];[...document.querySelectorAll('#stage .opts button')].find(b=>b.textContent===it.o[it.a]).click()})()"); sp.wait_for_timeout(300)
    chk('opening the text first means it does not count as independent',sp.evaluate("ok")==1)
    sp.click('[data-m=repeat]'); sp.wait_for_timeout(300); sp.click('#yes'); sp.wait_for_timeout(500); chk('repeat mode: parent tap counts and moves on',sp.evaluate("ok")==1 and sp.evaluate("round")==1)
    sp.click('[data-m=talk]'); sp.wait_for_timeout(300); chk('talk mode shows 3 guiding questions and a 3-point parent checklist',sp.locator('#stage li').count()==3 and sp.locator('.ck').count()==3)
    sp.locator('.ck').nth(0).check(); sp.locator('.ck').nth(1).check(); sp.click('#nx'); sp.wait_for_timeout(300); chk('talk: 2 of 3 ticks counts',sp.evaluate("ok")==1)
    chk('speak station uses no microphone or audio recording APIs',not sp.evaluate("/getUserMedia|MediaRecorder|SpeechRecognition/.test(document.documentElement.innerHTML)"))
    sp.evaluate("deck=deck.slice(0,1);round=0;ok=0;mode='talk';show();document.querySelector('.ck').click();document.querySelectorAll('.ck')[1].click();document.getElementById('nx').click()"); sp.wait_for_timeout(400)
    chk('result stored in zhGameLast[pid][speak-station]',sp.evaluate("JSON.parse(localStorage.zhGameLast).k['speak-station'].n")==1)
    # --- weekly report + home
    h=page('chinese.html'); h.wait_for_timeout(800)
    chk('home has the Study Center tiles',h.locator('.ph-study a').count()==3)
    h.evaluate("v2OpenParent&&v2OpenParent()"); h.wait_for_timeout(600)
    txt=h.evaluate("(()=>{try{return weeklyText(weeklyData(),'T')}catch(e){return 'ERR'}})()"); chk('weekly report builds a plain-text summary',txt!='ERR' and '学习天数' in txt and '建议' in txt)
    chk('weekly report derives from existing data only (no new key)',not any('week' in k.lower() for k in h.evaluate("Object.keys(localStorage)")))
    # --- books
    bk=page('huaben.html',None); bk.wait_for_selector('.bk-card'); chk('picture book park lists 28 books (18 + 10 encyclopedia)',bk.locator('.bk-card').count()==28)
    bk.locator('.bk-card',has_text='小熊猫学游泳').click(); bk.wait_for_selector('.bk-stage'); bk.wait_for_function("document.querySelector('.bk-stage img')&&document.querySelector('.bk-stage img').naturalWidth>0",timeout=8000); chk('new-art book opens with a picture',True)
    chk('no page errors',not errs); print(errs[:3]); b.close()
print('%d / %d'%tuple(ok)); sys.exit(0 if ok[0]==ok[1] else 1)
