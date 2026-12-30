# SIMULATED read-along tests (headless Chromium, fake mic + stubbed SpeechRecognition). Not a real-device test.
import subprocess,time,json,os
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
srv=subprocess.Popen(['python3','-m','http.server','8778','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
STUB="""window.speechSynthesis=undefined;window.__script=[];window.__starts=0;
function R(){const r=this;r.start=()=>{window.__starts++;window.__localSeen.push(r.processLocally);const a=window.__script.shift()||{};setTimeout(()=>{if(a.err){r.onerror&&r.onerror({error:a.err})}else if(a.say!==undefined){r.onresult&&r.onresult({results:[Object.assign([{transcript:a.say}],{isFinal:true})]})}r.onend&&r.onend()},30)};r.abort=()=>{};r.stop=()=>{}}
R.available=async()=>window.__avail||'available';R.install=async()=>{window.__installed=1;window.__avail='available';return true};window.__localSeen=[];
window.SpeechRecognition=R;window.webkitSpeechRecognition=R;HTMLMediaElement.prototype.play=function(){const a=this;setTimeout(()=>a.onended&&a.onended(),40);return Promise.resolve()};"""
R=[]
def chk(n,c): R.append(bool(c)); print('PASS' if c else 'FAIL',n)
def ev(pg): return pg.evaluate("JSON.parse(localStorage.zhBookEvidence||'{\"events\":[]}').events")
try:
 with sync_playwright() as p:
    def new(sr=True,deny=False,avail=None,ignore=False):
        b=p.chromium.launch(args=['--use-fake-device-for-media-stream']+([] if deny else ['--use-fake-ui-for-media-stream']))
        ctx=b.new_context(viewport={'width':430,'height':900},permissions=[] if deny else ['microphone']); pg=ctx.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)))
        pg.add_init_script(STUB+("" if sr else "window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;")+(f"window.__avail={avail!r};" if avail else "")+("Object.defineProperty(R.prototype,'processLocally',{get(){return false},set(v){}});" if ignore else ""))
        pg.goto('http://localhost:8778/huaben.html'); pg.click('#tWorld'); pg.wait_for_selector('#world h2'); pg.wait_for_timeout(2800)
        pg.click('.bk-card:has-text("我的一天") >> nth=0'); pg.wait_for_selector('.bk-stage'); pg.wait_for_timeout(300); pg.b=b; return pg   # 我的一天, p1 "早上，我起床了。"
    txt=lambda pg:pg.inner_text('.bk-rmsg')
    pg=new(); chk('read panel on page, privacy note shown',pg.locator('.bk-read').count()==1 and '不会上传' in pg.inner_text('.bk-rfine'))
    chk('one word chip per non-punctuation word',pg.locator('.bk-rw').count()==4)
    pg.evaluate("window.__script=[{say:'早上我起床了'}]"); pg.click('.bk-rbtn'); pg.wait_for_timeout(1300)
    chk('recogniser started with processLocally=true (on-device only)',pg.evaluate('window.__localSeen').count(True)==pg.evaluate('window.__starts') and pg.evaluate('window.__starts')>=1)
    chk('ding plays before the first reading, then the happy jingle + 3 stars',pg.evaluate('BookEngine.sfxLog').__getitem__(slice(0,2))==['start','great'] and pg.locator('.bk-rstars').inner_text()=='⭐⭐⭐')
    pg.wait_for_timeout(1300)
    chk('spoken cue: 请读 before the ding, then spoken praise after the jingle; clips exist',pg.evaluate('BookEngine.voiceLog').__getitem__(slice(0,2))==['start','great'] and all(os.path.getsize(os.path.join(ROOT,'books','_feedback',k+'.mp3'))>1000 for k in ['start','great','almost','retry','silent','done3']))
    chk('perfect reading → praise, all words green',('读得真好' in txt(pg)) and pg.locator('.bk-rw.ok').count()==4)
    e=[x for x in ev(pg) if x['skill']=='read_aloud']
    chk('one first-try assessment event, correct, skill read_aloud',len(e)==1 and e[0]['kind']=='assessment' and e[0]['first'] and e[0]['correct'])
    pg.evaluate("window.__script=[{say:'早上我起床了'}]"); pg.click('.bk-rbtn'); pg.wait_for_timeout(1300)
    chk('re-reading a passed page adds no second event',len([x for x in ev(pg) if x['skill']=='read_aloud'])==1)
    pg.b.close()
    pg=new(); pg.evaluate("window.__script=[{say:'早上'},{say:'早上我起床了'}]")
    pg.click('.bk-rbtn'); pg.wait_for_timeout(1300)
    chk('partial reading → not-perfect jingle and fewer stars',pg.evaluate('BookEngine.sfxLog')[-1] in ('almost','retry') and pg.locator('.bk-rstars').inner_text() in ('⭐⭐☆','⭐☆☆'))
    chk('partial → encouraged, missed words orange, heard words green',('再试' in txt(pg) or '快对了' in txt(pg)) and pg.locator('.bk-rw.miss').count()>=1 and pg.locator('.bk-rw.ok').count()>=1)
    pg.click('.bk-rbtn'); pg.wait_for_timeout(1300)
    e=[x for x in ev(pg) if x['skill']=='read_aloud']; k={x['kind'] for x in e}
    chk('failed first try recorded as not-correct; later success only a RETRY event',any(x['kind']=='assessment' and not x['correct'] for x in e) and 'retry' in k)
    chk('retry never counts as first attempt',all(not x['first'] for x in e if x['kind']=='retry'))
    pg.b.close()
    pg=new(); pg.evaluate("window.__script=[{say:'你好'},{say:'你好'},{say:'你好'}]")
    for _ in range(3): pg.click('.bk-rbtn'); pg.wait_for_timeout(1300)
    chk('3 misses → kind message, no crash, mic usable again',('没关系' in txt(pg)) and not pg.errs and pg.locator('.bk-rbtn:not([disabled])').count()==1)
    pg.b.close()
    pg=new(); pg.evaluate("window.__script=[{err:'no-speech'}]"); pg.click('.bk-rbtn'); pg.wait_for_timeout(1300)
    chk('silence → soft cue sound after the ding',pg.evaluate('BookEngine.sfxLog')[-2:]==['start','silent'])
    chk('silence → told to move closer, can tap again',('没听见' in txt(pg)) and pg.locator('.bk-rbtn:not([disabled])').count()==1 and not [x for x in ev(pg) if x['skill']=='read_aloud'])
    pg.b.close()
    pg=new(deny=True); pg.click('.bk-rbtn'); pg.wait_for_timeout(800)
    chk('mic blocked → explains how to allow it, no event, no crash',('麦克风' in txt(pg)) and not pg.errs and not [x for x in ev(pg) if x['skill']=='read_aloud'])
    pg.b.close()
    # privacy: never fall back to cloud recognition
    pg=new(avail='unavailable'); pg.click('.bk-rbtn'); pg.wait_for_timeout(400); chk('no on-device Chinese recogniser → self-read only, recogniser never started',pg.locator('.bk-rbtn').inner_text().startswith('✅') and pg.evaluate('window.__starts')==0 and '不会上传' in txt(pg)+pg.inner_text('.bk-rfine'))
    pg.b.close()
    pg=new(ignore=True); pg.evaluate("window.__script=[{say:'早上我起床了'}]"); pg.click('.bk-rbtn'); pg.wait_for_timeout(1300)
    chk('browser ignores processLocally → refuses, never listens',pg.evaluate('window.__starts')==0 and pg.locator('.bk-rbtn').inner_text().startswith('✅'))
    pg.b.close()
    pg=new(avail='downloadable'); pg.click('.bk-rbtn'); pg.wait_for_timeout(400); chk('speech pack not installed → offers one-time download',pg.locator('.bk-rbtn').inner_text().startswith('⬇'))
    pg.click('.bk-rbtn'); pg.wait_for_timeout(1300); chk('after download the read button works on-device',pg.evaluate('window.__installed')==1 and pg.locator('.bk-rbtn').inner_text().startswith('🎤'))
    pg.evaluate("window.__script=[{say:'早上我起床了'}]"); pg.click('.bk-rbtn'); pg.wait_for_timeout(1300); chk('and reads correctly',('读得真好' in txt(pg)))
    pg.b.close()
    pg=new(); pg.evaluate("window.__script=[{say:'x'}]"); pg.evaluate("1")
    reqs=[]; pg.on('request',lambda r:reqs.append(r.url)); pg.click('.bk-rbtn'); pg.wait_for_timeout(1300)
    chk('no network request leaves localhost while reading',all(u.startswith(('http://localhost','data:','blob:')) for u in reqs))
    pg.b.close()
    pg=new(sr=False); pg.click('.bk-rbtn'); pg.wait_for_timeout(300); chk('no speech recognition at all → self-read button',pg.locator('.bk-rbtn').inner_text().startswith('✅'))
    pg.click('.bk-rbtn'); pg.wait_for_timeout(200); e=[x for x in ev(pg) if x['skill']=='read_aloud']
    chk('self-read is EXPOSURE only (never mastery)',len(e)==1 and e[0]['kind']=='exposure')
    pg.b.close()
    pg=new(); pg.click('text=下一页'); pg.wait_for_timeout(200)
    chk('every page has its own read panel, other features intact (builder, hotspots)',pg.locator('.bk-read').count()==1 and pg.locator('.bk-build').count()==1 and pg.locator('.bk-hot').count()>=5)
    pg.b.close()
finally:
    srv.kill()
print(sum(R),'/',len(R)); raise SystemExit(0 if all(R) else 1)
