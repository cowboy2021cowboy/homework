# Parent switch for online speech recognition (default OFF). SIMULATED recogniser; not a real-device test.
import sys
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
ANDROID='Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36'
IPAD='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
def trap(say='向上飞',has_avail=False,avail='available'):
    a="R.available=function(){window.__sr.avail++;return Promise.resolve('%s')};"%avail if has_avail else ""
    return """window.__sr={ctor:0,avail:0,start:0,local:[]};
function R(){window.__sr.ctor++;var s=this,pl;Object.defineProperty(this,'processLocally',{get:function(){return pl},set:function(v){pl=v}});
this.start=function(){window.__sr.start++;window.__sr.local.push(pl);setTimeout(function(){var r=[{transcript:'%s',confidence:.9}];r.isFinal=true;s.onresult&&s.onresult({results:[r]});s.onend&&s.onend()},40)};this.abort=function(){};this.stop=function(){}}
%s window.SpeechRecognition=R;window.webkitSpeechRecognition=R;HTMLMediaElement.prototype.play=function(){var a=this;setTimeout(function(){a.onended&&a.onended()},30);return Promise.resolve()};"""%(say,a)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    def mk(url,init,ua=None,touch=False):
        c=b.new_context(user_agent=ua,viewport={'width':390,'height':800},has_touch=touch,is_mobile=bool(ua and 'Android' in ua),permissions=['microphone']); g=c.new_page(); e=[]; g.on('pageerror',lambda x:e.append(str(x))); g.add_init_script(init); g.goto(url); g.wait_for_timeout(500); return c,g,e
    D='http://localhost:8812/games/voice-dragon/index.html'
    # --- dragon, phone, switch ON
    c,g,e=mk(D,trap()+"localStorage.setItem('zhVoiceCloud','1');",ANDROID,True)
    g.evaluate("document.querySelector('details').open=true"); g.select_option('#mode','listen'); g.click('#start'); g.wait_for_function("active&&task")
    chk('phone + switch ON: mic visible with online-recognition notice',g.is_visible('#mic') and g.is_visible('#micnote2'))
    g.evaluate("task=words[0]"); g.click('#mic'); g.wait_for_timeout(500)
    sr=g.evaluate("window.__sr")
    chk('phone + ON: recogniser started, available() never called, processLocally not forced',sr['start']==1 and sr['avail']==0 and sr['local'][0] is None)
    chk('phone + ON: voice answer scored',g.inner_text('#score')=='⭐ 1' and not e); c.close()
    # --- dragon, phone, switch OFF (default)
    c,g,e=mk(D,trap(),ANDROID,True); chk('phone + OFF (default): mic hidden, nothing touched',g.is_hidden('#mic') and g.evaluate("window.__sr.ctor+window.__sr.avail")==0); c.close()
    # --- dragon, iPad (reports as Mac, has touch)
    c,g,e=mk(D,trap()+"localStorage.setItem('zhVoiceCloud','1');Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});",IPAD,True)
    chk('iPadOS is treated as a tablet (no available() call)',g.evaluate("VoicePref.isPhone()")==True and g.evaluate("window.__sr.avail")==0 and g.is_visible('#mic')); c.close()
    c,g,e=mk(D,trap()+"Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});",IPAD,True); chk('iPad + OFF: mic hidden',g.is_hidden('#mic')); c.close()
    # --- dragon, desktop: local is preferred even when the switch is ON
    c,g,e=mk(D,trap(has_avail=True)+"localStorage.setItem('zhVoiceCloud','1');")
    g.evaluate("document.querySelector('details').open=true"); g.select_option('#mode','listen'); g.click('#start'); g.wait_for_function("active&&task"); g.evaluate("task=words[0]"); g.click('#mic'); g.wait_for_timeout(600)
    sr=g.evaluate("window.__sr"); chk('desktop + ON + on-device available: still on-device (processLocally true)',sr['local']==[True] and g.is_hidden('#micnote2')); c.close()
    c,g,e=mk(D,trap(has_avail=True,avail='unavailable')+"localStorage.setItem('zhVoiceCloud','1');")
    g.evaluate("document.querySelector('details').open=true"); g.select_option('#mode','listen'); g.click('#start'); g.wait_for_function("active&&task"); g.evaluate("task=words[0]"); g.click('#mic'); g.wait_for_timeout(600)
    sr=g.evaluate("window.__sr"); chk('desktop + ON + no local pack: falls back to online',sr['start']==1 and sr['local']==[None] and g.is_visible('#micnote2')); c.close()
    c,g,e=mk(D,trap(has_avail=True,avail='unavailable'))
    g.evaluate("document.querySelector('details').open=true"); g.select_option('#mode','listen'); g.click('#start'); g.wait_for_function("active&&task"); g.click('#mic'); g.wait_for_timeout(500)
    chk('desktop + OFF + no local pack: never online',g.evaluate("window.__sr.start")==0 and g.is_hidden('#mic')); c.close()
    # --- picture book read-along on a phone
    def book(init,ua=None,touch=False):
        c,g,e=mk('http://localhost:8812/huaben.html',init,ua,touch); g.click('#tWorld'); g.wait_for_selector('#world h2'); g.wait_for_timeout(2500); g.click('.bk-card:has-text("我的一天") >> nth=0'); g.wait_for_selector('.bk-stage'); g.wait_for_timeout(300); return c,g,e
    c,g,e=book(trap('早上我起床了')+"localStorage.setItem('zhVoiceCloud','1');",ANDROID,True)
    chk('book (phone, ON): privacy note says online recognition',('在线识别' in g.inner_text('.bk-rfine')))
    g.click('.bk-rbtn'); g.wait_for_timeout(2500); sr=g.evaluate("window.__sr")
    chk('book (phone, ON): reading is recognised online, no available() call',sr['start']>=1 and sr['avail']==0 and sr['local'][0] is None and g.locator('.bk-rstars').inner_text()=='⭐⭐⭐' and not e); c.close()
    c,g,e=book(trap('早上我起床了'),ANDROID,True); g.click('.bk-rbtn'); g.wait_for_timeout(500)
    chk('book (phone, OFF): self-read, nothing touched',g.evaluate("window.__sr.ctor+window.__sr.start+window.__sr.avail")==0 and '不会上传' in g.inner_text('.bk-rfine')); c.close()
    # --- parent zone switch
    c,g,e=mk('http://localhost:8812/chinese.html',"window.SpeechRecognition=undefined;")
    g.evaluate("v2Unlocked=Date.now()+1e7;v2Tab='data';v2OpenParent()"); g.wait_for_timeout(300)
    chk('parent zone shows the switch, OFF by default',g.is_visible('#vpCloud') and not g.is_checked('#vpCloud') and g.evaluate("localStorage.getItem('zhVoiceCloud')") is None)
    g.check('#vpCloud'); chk('turning it on stores a per-device flag',g.evaluate("localStorage.getItem('zhVoiceCloud')")=='1')
    g.uncheck('#vpCloud'); chk('turning it off removes it',g.evaluate("localStorage.getItem('zhVoiceCloud')") is None)
    chk('flag is not part of synced/exported data',g.evaluate("!JSON.stringify(BACKUP_KEYS).includes('zhVoiceCloud')") and not e); c.close()
    b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
