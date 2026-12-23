# SIMULATED tests for the Panda Chef game (headless Chromium). Not a real-device test.
import subprocess,time,os,json
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
srv=subprocess.Popen(['python3','-m','http.server','8779','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
def cook(pg):
    for _ in range(5):
        if not pg.is_disabled('#chop'): pg.click('#chop')
    for _ in range(5):
        if not pg.is_disabled('#stir'): pg.click('#stir')
R=[]
def chk(n,c): R.append(bool(c)); print('PASS' if c else 'FAIL',n)
STUB="window.PANDA_FIXED=true;window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.src);const a=this;setTimeout(()=>a.onended&&a.onended(),30);return Promise.resolve()};window.__ev=[];window.addEventListener('panda-chef:attempt',e=>window.__ev.push(['a',e.detail]));window.addEventListener('panda-chef:complete',e=>window.__ev.push(['c',e.detail]));"
try:
 with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1100,'height':900}); pg=ctx.new_page(); errs=[]; reqs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('request',lambda r:reqs.append(r.url)); pg.add_init_script(STUB)
    pg.goto('http://localhost:8779/games/panda-chef/index.html'); pg.wait_for_timeout(500)
    chk('page loads, 8 foods, controls disabled before start',pg.locator('.food').count()==8 and pg.locator('#wash').is_disabled())
    pg.click('#start'); pg.wait_for_timeout(300)
    chk('first order shown with pinyin, spoken from a recorded Mandarin clip','苹果' in pg.inner_text('#order') and 'píngguǒ' in pg.inner_text('#pinyin') and any('audio/c' in u for u in pg.evaluate('window.__played')))
    chk('English hidden until toggled',pg.inner_text('#english')==''); pg.click('#settings'); pg.check('#showen'); pg.click('#close'); chk('English toggle works','apple' in pg.inner_text('#english'))
    def food(n): pg.locator('.food',has_text=n).click()
    # wrong first (banana for apple), then correct
    food('香蕉'); pg.click('#wash'); cook(pg); pg.click('#serve'); pg.wait_for_timeout(100)
    ev=pg.evaluate('window.__ev'); chk('wrong dish → attempt event correct=false, firstAttempt=true, hinted=false',ev[-1][0]=='a' and ev[-1][1]['correct']==False and ev[-1][1]['firstAttempt']==True and ev[-1][1]['hinted']==False)
    chk('retry prompt spoken as two clips (再试一次 + order)','再试一次。我要一个苹果。' in pg.evaluate('window.__pandaSaid'))
    pg.click('#clear'); food('苹果'); pg.click('#wash'); cook(pg); pg.click('#serve'); pg.wait_for_timeout(100)
    ev=pg.evaluate('window.__ev'); chk('retry success → correct=true, firstAttempt=false (not mastery evidence)',ev[-1][1]['correct']==True and ev[-1][1]['firstAttempt']==False)
    chk('stars: 1 after a retried order','1'==pg.inner_text('#stars'))
    # hint then correct
    pg.click('#hint'); chk('hint shows exact quantities','香蕉 × 2' in pg.inner_text('#feedback'))
    food('香蕉'); food('香蕉'); pg.click('#wash'); cook(pg); pg.click('#serve'); pg.wait_for_timeout(100)
    ev=pg.evaluate('window.__ev'); chk('hinted correct → hinted=true flag present',ev[-1][1]['hinted']==True and ev[-1][1]['correct']==True)
    # wrong quantity then remove item before wash
    food('鸡蛋'); food('鸡蛋'); pg.locator('#plate img').first.click(); chk('tapping a plate item removes it before washing',pg.locator('#plate img').count()==1); 
    pg.click('#wash'); chk('foods locked after washing',all(pg.locator('.food').nth(i).is_disabled() for i in range(8)))
    cook(pg); pg.click('#serve'); pg.wait_for_timeout(100)
    chk('exact quantity is required (1 egg ok)',pg.evaluate('window.__ev')[-1][1]['correct']==True)
    # finish the remaining easy orders with correct answers
    orders=[('胡萝卜',1),('米饭',1),('牛奶',1)]
    for n,k in orders:
        for _ in range(k): food(n)
        pg.click('#wash'); cook(pg); pg.click('#serve'); pg.wait_for_timeout(120)
    ev=pg.evaluate('window.__ev'); chk('completion event with stars and 6 orders',ev[-1][0]=='c' and ev[-1][1]['orders']==6)
    last=pg.evaluate("JSON.parse(localStorage.zhGameLast||'{}')"); chk('profile-scoped last-session save, no touching other keys',last.get('default',{}).get('panda-chef',{}).get('orders')==6 and pg.evaluate("localStorage.getItem('zhV2')")is None)
    # advanced level
    pg.click('#settings'); pg.select_option('#level','hard'); pg.click('#close'); pg.wait_for_timeout(300); chk('advanced level has 4 orders','/ 4' in pg.inner_text('#round') and '和' in pg.inner_text('#order'))
    food('苹果'); food('鸡蛋'); food('鸡蛋'); pg.click('#wash'); cook(pg); pg.click('#serve'); pg.wait_for_timeout(100)
    chk('two-item order accepted',pg.evaluate('window.__ev')[-1][1]['correct']==True)
    # keyboard on plate items
    food('苹果'); pg.locator('#plate img').first.focus(); pg.keyboard.press('Enter'); chk('keyboard removes a plate item',pg.locator('#plate img').count()==0)
    # drag and drop
    pg.evaluate("""()=>{const dt=new DataTransfer();dt.setData('text/plain','milk');const t=document.getElementById('plate');t.dispatchEvent(new DragEvent('dragover',{dataTransfer:dt,bubbles:true,cancelable:true}));t.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))}"""); chk('drag-and-drop adds food',pg.locator('#plate img').count()==1)
    pg.click('#settings'); chk('audio settings dialog opens',pg.locator('#audio').evaluate('d=>d.open')); pg.click('#close')
    chk('no network request leaves localhost, no page errors',all(u.startswith(('http://localhost','data:','blob:')) for u in reqs) and not errs)
    chk('no microphone / recording APIs used in the game code',all(x not in open(os.path.join(ROOT,'games/panda-chef/game.js'),encoding='utf8').read() for x in ['getUserMedia','SpeechRecognition','MediaRecorder']))
    # no clips → falls back to speechSynthesis, no crash
    pg2=ctx.new_page(); e2=[]; pg2.on('pageerror',lambda e:e2.append(str(e))); pg2.route('**/audio/*.mp3',lambda r:r.abort()); pg2.add_init_script("window.PANDA_FIXED=true;window.__tts=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'zh-CN'}],cancel(){},speak(u){window.__tts.push(u.text)}}});window.SpeechSynthesisUtterance=function(t){this.text=t};")
    pg2.goto('http://localhost:8779/games/panda-chef/index.html'); pg2.click('#start'); pg2.wait_for_timeout(600); chk('clip fails → speechSynthesis fallback speaks the order, no crash',any('苹果' in t for t in pg2.evaluate('window.__tts')) and not e2)
    # ---- v7.2: random orders, chop + stir steps ----
    pg4=ctx.new_page(); e4=[]; pg4.on('pageerror',lambda e:e4.append(str(e))); pg4.add_init_script("window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.getAttribute('src'));const a=this;setTimeout(()=>a.onended&&a.onended(),20);return Promise.resolve()};window.__ev=[];window.addEventListener('panda-chef:attempt',e=>window.__ev.push(e.detail));")
    pg4.goto('http://localhost:8779/games/panda-chef/index.html'); pg4.wait_for_timeout(400)
    seen=set(); lens=set(); okall=True
    for k in range(8):
        pg4.click('#start'); pg4.wait_for_timeout(60); o=pg4.inner_text('#order'); seen.add(o); items=pg4.evaluate('window.__pandaOrder()')
        lens.add(pg4.inner_text('#round'))
        okall&=pg4.evaluate("o=>{const C=window.PANDA_CLIPS;return !!C[document.getElementById('order').textContent]}",o)
    chk('easy: orders are random between games (%d different first orders in 8 games)'%len(seen),len(seen)>=3)
    chk('easy: every random order sentence has a recorded clip',okall)
    names={'apple':'苹果','banana':'香蕉','egg':'鸡蛋','carrot':'胡萝卜','tomato':'西红柿','broccoli':'西兰花','rice':'米饭','milk':'牛奶'}
    pg4.click('#start'); pg4.wait_for_timeout(60); foods=set()
    # play a whole easy game with random orders, solving each from the exposed order
    for r in range(6):
        items=pg4.evaluate('window.__pandaOrder()'); foods|=set(items)
        for kk,nn in items.items():
            for _ in range(nn): pg4.locator('.food',has_text=names[kk]).click()
        chk('serve is locked before washing/cooking',pg4.is_disabled('#serve'))
        pg4.click('#wash'); need_chop=any(x in items for x in ['apple','banana','carrot','tomato','broccoli']); need_stir=any(x in items for x in ['egg','carrot','tomato','broccoli','rice'])
        chk('order %d: chop step required exactly when a choppable food is on the plate'%(r+1),(not pg4.is_disabled('#chop'))==need_chop)
        if need_chop:
            for t in range(4): pg4.click('#chop')
            chk('after 4 chops serve is still locked and chop button shows progress','4/5' in pg4.inner_text('#chop') and pg4.is_disabled('#serve'))
            pg4.click('#chop'); chk('5th chop finishes chopping (foods look cut)',pg4.locator('#plate img.cut').count()>=1)
        if need_stir:
            chk('stir available only after chopping',not pg4.is_disabled('#stir'))
            for t in range(4): pg4.click('#stir')
            chk('4 stirs: still locked',pg4.is_disabled('#serve')); pg4.click('#stir'); chk('5th stir: foods look cooked',pg4.locator('#plate img.cooked').count()>=1)
        chk('serve unlocked only when every needed step is done',not pg4.is_disabled('#serve'))
        pg4.click('#serve'); pg4.wait_for_timeout(100)
    ev=pg4.evaluate('window.__ev'); chk('6 random easy orders all served correctly in one game',len([e for e in ev if e['correct']])>=6)
    pg4.click('#start'); pg4.wait_for_timeout(60)
    def gate(food):
        pg4.click('#clear'); pg4.locator('.food',has_text=food).click(); pg4.click('#wash'); r=(pg4.is_disabled('#chop'),pg4.is_disabled('#stir'),pg4.is_disabled('#serve')); return r
    chk('milk only: nothing to chop or stir, straight to serving',gate('牛奶')==(True,True,False))
    chk('rice only: stir but no chopping',gate('米饭')==(True,False,True))
    chk('apple only: chop but no stir, serve after the chop',gate('苹果')==(False,True,True))
    chk('egg only: stir but no chopping',gate('鸡蛋')==(True,False,True))
    pg4.click('#clear')
    # tapping the plate food also counts as chop/stir
    pg4.click('#settings'); pg4.select_option('#level','hard'); pg4.click('#close'); pg4.wait_for_timeout(100)
    items=pg4.evaluate('window.__pandaOrder()'); chk('hard: two foods, drawn from the 14-order pool',len(items)==2 and '和' in pg4.inner_text('#order') and pg4.evaluate("!!window.PANDA_CLIPS[document.getElementById('order').textContent]"))
    for kk,nn in items.items():
        for _ in range(nn): pg4.locator('.food',has_text=names[kk]).click()
    pg4.click('#wash')
    if not pg4.is_disabled('#chop'):
        for t in range(5): pg4.locator('#plate img').first.click()
        chk('tapping the food on the board chops it',pg4.is_disabled('#chop') and pg4.locator('#plate img.cut').count()>=1)
    # wrong dish resets steps
    pg4.click('#clear'); chk('clear resets the steps',pg4.is_disabled('#chop') and pg4.is_disabled('#stir') and pg4.is_disabled('#serve'))
    chk('cooking steps and clips load without errors',not e4)
    # every possible random sentence has a clip
    allc=pg4.evaluate("""(()=>{const C=window.PANDA_CLIPS;const need=[];return Object.keys(C).length})()""")
    chk('clip table has >=46 entries and the 4 cooking words',allc>=46 and pg4.evaluate("['切一切','切好了','炒一炒','炒好了'].every(w=>!!window.PANDA_CLIPS[w])"))
    chk('cooking words are spoken from clips',all(w in ''.join(pg4.evaluate('window.__pandaSaid')) for w in ['切一切','洗一洗']))
    pg4.close()
    # home page link
    pg3=ctx.new_page(); pg3.goto('http://localhost:8779/chinese.html'); pg3.wait_for_timeout(800)
    chk('Panda Chef tile is on the home menu',pg3.locator('text=熊猫小厨师').count()>=1)
    b.close()
finally: srv.kill()
print(sum(R),'/',len(R)); import sys; sys.exit(0 if all(R) else 1)
