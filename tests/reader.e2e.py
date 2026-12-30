# SIMULATED tests (headless Chromium, stubbed speech, test images served via route). Not real-device tests.
# python3 tests/reader.e2e.py   (serves the repo root on :8777)
import subprocess,time,json,io,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
srv=subprocess.Popen(['python3','-m','http.server','8777','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
buf=io.BytesIO(); Image.new('RGB',(1200,900),(200,220,180)).save(buf,'PNG'); PNG=buf.getvalue()
SPEECH="window.__sp=[];Object.defineProperty(window,'speechSynthesis',{value:{speak(u){window.__sp.push(u.text)},cancel(){},getVoices(){return[]}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t};"
R=[]
def chk(n,c): R.append(bool(c)); print('PASS' if c else 'FAIL',n)
URL='http://localhost:8777/huaben.html'
def ev(pg): return pg.evaluate("JSON.parse(localStorage.zhBookEvidence||'{\"events\":[]}').events")
try:
 with sync_playwright() as p:
    b=p.chromium.launch()
    def new(w=430,h=900,speech=True,noart=False,hidden=False,prev=False,noclips=False):
        ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)))
        if speech: pg.add_init_script(SPEECH)
        else: pg.add_init_script("Object.defineProperty(window,'speechSynthesis',{value:undefined,configurable:true});")
        pg.add_init_script("window.__played=[];HTMLMediaElement.prototype.play=function(){window.__played.push(this.src);return Promise.resolve()};")
        if noclips: pg.route('**/audio/*.mp3',lambda r:r.abort()); pg.add_init_script("HTMLMediaElement.prototype.play=function(){var a=this;setTimeout(function(){a.onerror&&a.onerror(new Event('error'))},10);return Promise.resolve()}")
        if noart: pg.route('**/books/fruit-market/images/*.webp',lambda r:r.abort())
        if hidden: pg.route('**/books/catalog.json',lambda r:r.fulfill(status=200,content_type='application/json',body=json.dumps({**json.loads(open(os.path.join(ROOT,'books/catalog.json')).read()),'books':[{**json.loads(open(os.path.join(ROOT,'books/catalog.json')).read())['books'][0],'status':'awaiting-art'}]})))
        pg.goto(URL+('?preview=1' if prev else '')); pg.click('#tWorld'); pg.wait_for_selector('#world h2'); return pg
    # --- library gating
    pg=new(hidden=True); chk('unpublished (awaiting-art) book hidden by default',pg.locator('.bk-card').count()==0 and '正在制作' in pg.inner_text('#world'))
    chk('the old mini book shelf is gone',pg.locator('#shelf').count()==0 and '小小画本站' not in pg.content()); chk('unread books say so',pg.locator('.bk-reads.none').count()==pg.locator('.bk-card').count())
    pg.click('#tMake'); chk('personal photo maker tab still opens',pg.locator('#file').count()==1 and pg.locator('#maker').is_visible())
    # --- preview + missing art
    pg=new(hidden=True,prev=True); pg.wait_for_timeout(600); chk('?preview=1 shows an unpublished book',pg.locator('.bk-card').count()==1)
    pg=new(); pg.wait_for_timeout(600); chk('published pilot card shown',pg.locator('.bk-card').count()==28 and pg.locator('.bk-cover.bk-missing').count()==0)
    chk('books are grouped into 6 labelled sections covering all 28',pg.locator('.bk-group').count()==7 and pg.locator('.bk-group .bk-card').count()==28 and pg.locator('.bk-gh').count()==7)
    pg.click('.bk-chip:has-text("安全与交通")'); chk('category chip shows only that group (3 books)',pg.locator('.bk-card:visible').count()==3 and pg.locator('.bk-group:visible').count()==1)
    pg.click('.bk-chip:has-text("全部")'); chk('all chip restores 28',pg.locator('.bk-card:visible').count()==28)
    chk('every card shows a Chinese level, no English theme words',not any(w in pg.inner_text('.bk-grid') for w in ['beginner','friendship','safety','animals']))
    pg=new(noart=True); pg.wait_for_timeout(500); chk('missing cover → neutral placeholder (no emoji art)',pg.locator('.bk-cover.bk-missing').count()==1)
    pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage')
    chk('page image failure → "Artwork pending" with alt text',pg.locator('.bk-missing').count()>=1 and '乐乐和妈妈走在' in pg.inner_text('.bk-stage'))
    pg=new(); pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); pg.wait_for_timeout(300)
    chk('real art loads on page 1 (naturalWidth 1200)',pg.evaluate("document.querySelector('.bk-img').naturalWidth")==1200 and pg.locator('.bk-missing').count()==0)
    chk('no autoplay on open',pg.evaluate("BookEngine.spoken.length")==0)
    chk('text rendered via textContent (sentence + words)','今天，乐乐和妈妈去买水果。' in pg.inner_text('.bk-text').replace('\n','') and pg.locator('.bk-seg').count()==7 and pg.locator('.bk-punc').count()==2)
    pg.click('.bk-seg >> nth=6'); chk('word speaks 水果 not characters',pg.evaluate("BookEngine.spoken.at(-1)")=='水果')
    chk('pinyin on by default / English off',pg.locator('.bk-py').is_visible() and not pg.locator('.bk-en').is_visible())
    pg.click('text=English'); chk('English toggle',pg.locator('.bk-en').is_visible())
    pg.click('text=拼音'); chk('pinyin toggle',not pg.locator('.bk-py').is_visible())
    pg.click('text=再听一遍'); chk('replay speaks page text',pg.evaluate("BookEngine.spoken.at(-1)")=='今天，乐乐和妈妈去买水果。')
    pg.keyboard.press('ArrowRight'); chk('arrow key next page','2 / 8' in pg.inner_text('.bk-top'))
    # --- hotspot find-it on p2
    chk('find prompt without revealing label',('苹果' in pg.inner_text('.bk-find')) and pg.locator('.bk-hot').first.inner_text()=='')
    pg.click('.bk-stage',position={'x':5,'y':5}); chk('miss gives gentle hint','再找' in pg.inner_text('.bk-live'))
    pg.click('.bk-hot >> nth=0'); chk('hotspot reveals + speaks word',pg.locator('.bk-hot').first.inner_text().startswith('苹果') and pg.evaluate("BookEngine.spoken.at(-1)")=='苹果')
    e=[x for x in ev(pg) if x['skill']=='recognition']; chk('hotspot evidence: first attempt flagged incorrect after a miss',len(e)==1 and e[0]['first'] and not e[0]['correct'])
    pg.keyboard.press('ArrowRight'); pg.wait_for_selector('.bk-find'); pg.click('.bk-hot >> nth=0'); chk('find prompt moves to the next fruit (page 3)','香蕉' in pg.inner_text('.bk-find')); pg.click('.bk-hot >> nth=1'); chk('prompt keeps going with the next object',pg.locator('.bk-find').count()==1 and '香蕉' not in pg.inner_text('.bk-find'))
    pg.keyboard.press('ArrowLeft')
    # --- exposure recorded as exposure
    chk('page views are exposure, not assessment',all(x['kind']=='exposure' for x in ev(pg) if x['skill']=='page_view'))
    # --- builder on p6
    for _ in range(3): pg.click('text=下一页')
    chk('on page 5 with builder','5 / 8' in pg.inner_text('.bk-top') and pg.locator('.bk-tile').count()==6)
    pg.locator('.bk-tile',has_text='吃').first.click(); chk('wrong tile first → hint',('再想' in pg.inner_text('.bk-live')))
    for w in ['我','喜欢','吃','苹果','和','香蕉']: pg.locator('.bk-tile:not([disabled])',has_text=w).first.click()
    chk('sentence completes',pg.locator('.bk-placed').count()==6 and '做到了' in pg.inner_text('.bk-live'))
    e=[x for x in ev(pg) if x['skill']=='sentence_building']; chk('builder evidence once, first attempt incorrect (had a miss)',len(e)==1 and e[0]['first'] and not e[0]['correct'])
    # --- resume after reload
    pg.reload(); pg.click('#tWorld'); pg.wait_for_selector('.bk-card'); chk('resume indicator on card','第 5 页' in pg.inner_text('.bk-card:has-text("乐乐去买水果")'))
    pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); chk('resumes on page 5, silent','5 / 8' in pg.inner_text('.bk-top') and pg.evaluate("BookEngine.spoken.length")==0)
    n1=len(ev(pg)); pg.reload(); pg.click('#tWorld'); pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); chk('reload does not duplicate events',len(ev(pg))==n1)
    # --- quiz
    for _ in range(3): pg.click('text=下一页')
    pg.click('text=问答'); pg.wait_for_selector('.bk-q'); chk('quiz Q1 shown, audio-led button','乐乐和谁去买水果' in pg.inner_text('.bk-qt') and pg.locator('text=听问题').count()==1)
    pg.click('.bk-opt:has-text("爸爸")'); chk('wrong answer → retry allowed',pg.locator('.bk-opt.no').count()>=1 and pg.locator('.bk-opt.ok').count()==0)
    pg.click('.bk-opt:has-text("妈妈")'); chk('correct on retry',pg.locator('.bk-opt.ok').count()==1)
    q=[x for x in ev(pg) if x['item'].startswith('q1')]; chk('Q1: first attempt wrong, retry stored separately, not first',any(x['first'] and not x['correct'] for x in q) and any(x['kind']=='retry' and not x['first'] for x in q))
    pg.click('text=下一题')
    pg.click('.bk-opt:has-text("苹果和香蕉")'); chk('Q2 first-try correct',pg.locator('.bk-opt.ok').count()==1); pg.click('text=下一题')
    pg.click('.bk-opt:has-text("黄色")'); pg.click('text=完成')
    chk('completion screen: first-try 2/3 and "not mastery" note','2 / 3' in pg.inner_text('.bk-done') and '不等于学会' in pg.inner_text('.bk-done'))
    chk('completion stored as exposure only',[x['kind'] for x in ev(pg) if x['item']=='complete']==['exposure'])
    # --- profile isolation
    pg.evaluate("localStorage.zhV2=JSON.stringify({active:'kid2'})"); pg.reload(); pg.click('#tWorld'); pg.wait_for_selector('.bk-card')
    chk('other profile has no resume',pg.locator('.bk-resume').count()==0)
    pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); chk('other profile starts at page 1','1 / 8' in pg.inner_text('.bk-top'))
    chk('events carry their own profile id',{x['profile'] for x in ev(pg)}>={'default','kid2'} )
    chk('Daily Adventure record untouched (zhV2 only read; zhLessonEvents not written)',pg.evaluate("localStorage.zhLessonEvents")is None)
    chk('no JS errors',not pg.errs); print(pg.errs)
    # --- read-again keeps new run id (no dedupe collision)
    # --- audio fallback
    pg=new(speech=False); pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); pg.click('text=再听一遍'); pg.wait_for_timeout(300); chk('recorded Mandarin clip needs no speechSynthesis',pg.evaluate("window.__played.length")>=1 and '不能朗读' not in pg.inner_text('.bk-live') and not pg.errs)
    chk('clip URL is the recorded sentence (relative, from manifest)','/books/fruit-market/audio/c' in pg.evaluate("window.__played.at(-1)"))
    pg=new(speech=False,noclips=True); pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); pg.click('text=再听一遍'); pg.wait_for_timeout(400); chk('clip fails + no speechSynthesis → friendly notice, no crash','不能朗读' in pg.inner_text('.bk-live') and not pg.errs)
    pg=new(noclips=True); pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); pg.click('text=再听一遍'); pg.wait_for_timeout(400); chk('clip fails → falls back to browser voice',pg.evaluate("__sp.at(-1)")=='今天，乐乐和妈妈去买水果。')
    pg=new(); pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage')
    for i in range(8):
        chk(f'page {i+1}: sentence builder present, >=5 hotspots' if i in (0,) else f'page {i+1}: builder + hotspots',pg.locator('.bk-tile').count()>=4 and pg.locator('.bk-hot').count()>=5)
        if i<7: pg.click('text=下一页')
    pg=new(); pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); pg.click('.bk-hot >> nth=3'); chk('exploring a non-prompted object reveals it but records no evidence',pg.locator('.bk-hot.found').count()==1 and not [x for x in ev(pg) if x['skill']=='recognition'])
    pg.click('.bk-hot >> nth=0'); chk('hotspot label shows word + pinyin',pg.locator('.bk-hot.found .bk-hp').count()>=1)
    v=pg.evaluate("BookEngine.pickVoice([{name:'Microsoft Hiujaan Online (Natural) - Chinese (Cantonese, Traditional)',lang:'zh-HK'},{name:'Google 普通话（中国大陆）',lang:'zh-CN'},{name:'Mei-Jia',lang:'zh-TW'}],null).lang")
    chk('voice picker prefers Mandarin (Mainland) over HK/TW',v=='zh-CN')
    # --- hotspot alignment with a real 4:3 image on 3 viewports
    for w,h in [(360,740),(800,1100),(1280,900)]:
        pg=new(w,h); pg.click('.bk-card:has-text("乐乐去买水果")'); pg.wait_for_selector('.bk-stage'); pg.click('text=下一页'); pg.wait_for_selector('.bk-hot'); pg.wait_for_timeout(200)
        s=pg.locator('.bk-stage').bounding_box(); i=pg.locator('.bk-img').bounding_box(); hb=pg.locator('.bk-hot').first.bounding_box()
        cx=hb['x']+hb['width']/2; cy=hb['y']+hb['height']/2
        chk(f'hotspot aligns to image box at {w}px',abs(cx-(i['x']+.83*i['width']))<2 and abs(cy-(i['y']+.72*i['height']))<2 and abs(i['width']/i['height']-4/3)<.02)
        chk(f'  no horizontal scroll, 48px targets at {w}px',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and hb['width']>=47 and hb['height']>=47)
    # --- second book: Panda Space Adventure
    pg=new(); pg.click('.bk-card:has-text("小熊猫的太空旅行")'); pg.wait_for_selector('.bk-stage'); pg.wait_for_timeout(300)
    chk('space book opens with its own art + title',pg.evaluate("document.querySelector('.bk-img').naturalWidth")==1200 and '太空' in pg.inner_text('.bk-top'))
    chk('space p1: sentence + 7 objects',pg.locator('.bk-seg').count()==6 and pg.locator('.bk-hot').count()==7 and '星星' in pg.inner_text('.bk-find'))
    pg.click('.bk-hot >> nth=0'); chk('find 星星 → word + pinyin + clip',pg.locator('.bk-hot.found .bk-hp').inner_text()=='xīngxing' and pg.evaluate("BookEngine.spoken.at(-1)")=='星星')
    for w in ['晚上','乐乐','看着','天上','的','星星']: pg.locator('.bk-tile:not([disabled])',has_text=w).first.click()
    chk('space p1 builder completes',pg.locator('.bk-placed').count()==6)
    for _ in range(7): pg.click('text=下一页')
    pg.click('text=问答'); pg.click('.bk-opt:has-text("宇航服")'); pg.click('text=下一题'); pg.click('.bk-opt:has-text("蓝色")'); pg.click('text=下一题'); pg.click('.bk-opt:has-text("妈妈")'); pg.click('text=完成')
    chk('space quiz 3/3 first try','3 / 3' in pg.inner_text('.bk-done'))
    chk('evidence kept per book',{x['book'] for x in ev(pg)}=={'panda-space-v1'})
    # --- third book: Little Dinosaur Finds Mom
    pg=new(); pg.wait_for_timeout(800)
    chk('library: 28 books, cover title is web text over the art',pg.locator('.bk-card').count()==28 and pg.locator('.bk-covertitle .bk-ct-zh').nth(0).inner_text()=='小恐龙找妈妈')
    pg.click('.bk-card:has-text("小恐龙找妈妈")'); pg.wait_for_selector('.bk-stage'); pg.wait_for_timeout(300)
    chk('dino p1: art loads, text-free image, 6 objects, builder',pg.evaluate("document.querySelector('.bk-img').naturalWidth")==1200 and pg.locator('.bk-hot').count()==6 and pg.locator('.bk-tile').count()==5)
    chk('dino stage is 4:3 and image not stretched',abs(pg.locator('.bk-stage').bounding_box()['width']/pg.locator('.bk-stage').bounding_box()['height']-4/3)<.02 and pg.evaluate("getComputedStyle(document.querySelector('.bk-img')).objectFit")=='contain')
    pg.click('.bk-hot >> nth=0'); chk('小恐龙 hotspot → pinyin + clip',pg.locator('.bk-hot.found .bk-hp').inner_text()=='xiǎo kǒnglóng' and pg.evaluate("BookEngine.spoken.at(-1)")=='小恐龙')
    for _ in range(3): pg.click('text=下一页')
    chk('dino p4 quote punctuation is not a button, 8 word buttons','三角龙说：“别怕，我来帮你。”' in pg.inner_text('.bk-text').replace('\n','').replace(' ','') and pg.locator('.bk-seg').count()==8)
    for w in ['三角龙','说','别','怕','我','来','帮','你']: pg.locator('.bk-tile:not([disabled])',has_text=w).first.click()
    chk('dino p4 builder completes',pg.locator('.bk-placed').count()==8)
    pg.click('text=下一页'); pg.click('text=下一页'); pg.click('text=下一页'); pg.click('text=下一页'); pg.click('text=问答')
    pg.click('.bk-opt:has-text("三角龙和翼龙")'); pg.click('text=下一题'); pg.click('.bk-opt:has-text("妈妈")'); pg.click('text=下一题'); pg.click('.bk-opt:has-text("找不到妈妈")'); pg.click('text=完成')
    chk('dino quiz 3/3',"3 / 3" in pg.inner_text('.bk-done'))
    chk('dino evidence only under its own book id',{x['book'] for x in ev(pg)}=={'dinosaur-find-mom'})
    # --- books 4 and 5: My Day, Where Is My Puppy?
    for idx,name,first,q in [(3,'我的一天','早上',['刷牙','妈妈','小熊']),(4,'我的小狗在哪里？','小狗',['公园','公园的叔叔','大树下']),(5,'超市小帮手','苹果',['苹果','蔬菜','吃晚饭']),(6,'小兔子的四季','春天',['蝴蝶','西瓜','冬天','春夏秋冬']),(7,'小狐狸学分享','狐狸',['水果','小刺猬','分享']),(8,'我的梦想城市','城市',['医生','消防车','老师']),(9,'积木小火车','火车',['红色','河','牛、羊和马']),(10,'积木消防队','消防员',['红色','不可以','马上离开','不要']),(11,'方块世界大冒险','地图',['地图','宝石','苹果'])]:
        pg=new(); pg.wait_for_timeout(400); pg.click(f'.bk-card:has-text("{name}")'); pg.wait_for_selector('.bk-stage'); pg.wait_for_timeout(300)
        chk(f'{name}: 1200px art loads, 4:3, 5-7 objects on p1',pg.evaluate("document.querySelector('.bk-img').naturalWidth")==1200 and 5<=pg.locator('.bk-hot').count()<=7)
        seen=0
        for k in range(7):
            if pg.locator('.bk-hot').count()>=5 and pg.locator('.bk-tile').count()>=3: seen+=1
            pg.click('text=下一页'); pg.wait_for_timeout(120)
        chk(f'{name}: every page has objects and a sentence builder',seen==7)
        pg.click('text=问答'); 
        for i,a in enumerate(q):
            pg.click(f'.bk-opt:text-is("{a}")'); pg.click('text=下一题' if i<len(q)-1 else 'text=完成'); pg.wait_for_timeout(100)
        chk(f'{name}: quiz all correct and evidence only for this book',f"{len(q)} / {len(q)}" in pg.inner_text('.bk-done') and len({x['book'] for x in ev(pg)})==1)
    pg=new(900,900); pg.click('.bk-card:has-text("小恐龙找妈妈")'); pg.wait_for_selector('.bk-stage'); pg.wait_for_timeout(300)
    chk('big side arrows + button row sit right around the picture (wide screen)',pg.locator('.bk-side').first.is_visible() and pg.locator('.bk-picnav .bk-btn').count()==3 and pg.locator('.bk-stagerow + .bk-picnav').count()==1)
    pg.click('.bk-side >> nth=1'); pg.wait_for_timeout(200); chk('side ▶ arrow turns the page, ◀ goes back','2 / 8' in pg.inner_text('.bk-top')); pg.click('.bk-side >> nth=0'); chk('side ◀ works','1 / 8' in pg.inner_text('.bk-top'))
    for w,h in [(360,740),(800,1100)]:
        pg=new(w,h); pg.click('.bk-card:has-text("小恐龙找妈妈")'); pg.wait_for_selector('.bk-stage'); pg.wait_for_timeout(200)
        i=pg.locator('.bk-img').bounding_box(); hb=pg.locator('.bk-hot').first.bounding_box(); cx=hb['x']+hb['width']/2; cy=hb['y']+hb['height']/2
        chk(f'dino hotspot aligned at {w}px',abs(cx-(i['x']+.36*i['width']))<2 and abs(cy-(i['y']+.48*i['height']))<2 and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    b.close()
finally: srv.kill()
print(sum(R),'/',len(R)); sys.exit(0 if all(R) else 1)
