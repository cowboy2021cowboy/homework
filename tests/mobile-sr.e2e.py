# On phones/tablets (Android/iOS user agents) speech recognition must never be touched: no available(), no install(), no constructor, no start().
# (A real Samsung Internet tab crashed when the on-device check ran.) Simulated with an Android user agent; not a real-device test.
import sys
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
UA='Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36'
TRAP="""window.__sr={ctor:0,avail:0,install:0,start:0};
function R(){window.__sr.ctor++;this.start=function(){window.__sr.start++};this.abort=function(){};this.stop=function(){}}
R.available=function(){window.__sr.avail++;return Promise.resolve('available')};R.install=function(){window.__sr.install++;return Promise.resolve(true)};
window.SpeechRecognition=R;window.webkitSpeechRecognition=R;"""
def calls(pg): return pg.evaluate("Object.values(window.__sr).reduce((a,b)=>a+b,0)")
with sync_playwright() as p:
    b=p.chromium.launch()
    def mk(url):
        c=b.new_context(user_agent=UA,viewport={'width':390,'height':800},is_mobile=True,has_touch=True); g=c.new_page(); e=[]; g.on('pageerror',lambda x:e.append(str(x))); g.add_init_script(TRAP); g.goto(url); g.wait_for_timeout(500); return c,g,e
    # dragon
    c,g,e=mk('http://localhost:8811/games/voice-dragon/index.html')
    g.evaluate("document.querySelector('details').open=true"); g.select_option('#mode','listen'); g.click('#start'); g.wait_for_function("active&&task")
    chk('dragon (phone): mic button hidden, privacy note shown',g.is_hidden('#mic') and g.is_visible('#micnote'))
    g.click('#controls button >> nth=0'); g.wait_for_timeout(900)
    chk('dragon (phone): game still playable by buttons','⭐' in g.inner_text('#score'))
    chk('dragon (phone): speech API never touched',calls(g)==0 and not e); c.close()
    # voice check
    c,g,e=mk('http://localhost:8811/voice-check.html')
    chk('voice-check (phone): explains recognition is off',('手机' in g.inner_text('#env')) and g.is_visible('#chk')); g.click('#chk'); g.wait_for_timeout(300); g.click('#local'); g.wait_for_timeout(300)
    chk('voice-check (phone): never calls the speech API',calls(g)==0 and not e); c.close()
    # picture book read-along
    c,g,e=mk('http://localhost:8811/huaben.html'); g.click('#tWorld'); g.wait_for_selector('#world h2'); g.wait_for_timeout(2500); g.click('.bk-card >> nth=3'); g.wait_for_selector('.bk-stage'); g.wait_for_timeout(300)
    g.click('.bk-rbtn'); g.wait_for_timeout(500)
    chk('book (phone): read button turns into self-read, no recognition',calls(g)==0 and g.locator('.bk-rbtn').inner_text().startswith('✅') or '自己' in g.inner_text('.bk-rmsg') or '不能' in g.inner_text('.bk-rmsg'))
    chk('book (phone): speech API never touched',calls(g)==0 and not e); c.close()
    b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
