import sys
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
U='http://localhost:8809/voice-check.html'
NOSR="window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;"
def mk(b,init):
    ctx=b.new_context(); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script(init); pg.goto(U); pg.wait_for_timeout(500); return ctx,pg,errs
def stub(avail,flag_ok=True,events="[['onresult',{results:[Object.assign([{transcript:'你好',confidence:.9}],{isFinal:true})]}]]"):
    return f"""window.webkitSpeechRecognition=undefined;
window.SpeechRecognition=function(){{var s=this,pl=undefined;Object.defineProperty(this,'processLocally',{{get:function(){{return {'pl' if flag_ok else 'false'}}},set:function(v){{pl=v}}}});this.start=function(){{window.__pl=pl;setTimeout(function(){{s.onstart&&s.onstart();{events}.forEach(function(e){{s[e[0]]&&s[e[0]](e[1])}});s.onend&&s.onend()}},30)}};this.stop=function(){{}};}};
window.__availCalls=0;window.SpeechRecognition.available=function(){{window.__availCalls++;return Promise.resolve('{avail}')}};window.SpeechRecognition.install=function(){{return Promise.resolve(true)}};"""
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx,pg,errs=mk(b,NOSR); chk('no SR verdict',('没有语音识别' in pg.inner_text('#verdict')) ); chk('no page errors (no SR)',not errs); ctx.close()
    ctx,pg,errs=mk(b,stub('available')); chk('available() not called on load',pg.evaluate('window.__availCalls')==0 and '先点' in pg.inner_text('#verdict')); pg.click('#chk'); pg.wait_for_timeout(300); chk('on-device verdict ok','✅' in pg.inner_text('#verdict'))
    pg.click('#local'); pg.wait_for_timeout(400)
    chk('local test shows final transcript',('【最终】你好' in pg.inner_text('#log')) and pg.evaluate("window.__pl")==True)
    chk('cloud test disabled until adult consent',pg.is_disabled('#cloud')); pg.check('#okcloud'); chk('consent enables cloud',pg.is_enabled('#cloud')); ctx.close()
    ctx,pg,errs=mk(b,stub('downloadable')); pg.click('#chk'); pg.wait_for_timeout(300); chk('downloadable shows install',pg.is_visible('#install') and '还差一步' in pg.inner_text('#verdict'))
    pg.click('#install'); pg.wait_for_timeout(200); chk('install done message','已下载' in pg.inner_text('#install')); ctx.close()
    ctx,pg,errs=mk(b,stub('unavailable')); pg.click('#chk'); pg.wait_for_timeout(300); chk('unavailable explains self-read','自己读' in pg.inner_text('#verdict')); ctx.close()
    ctx,pg,errs=mk(b,stub('available',flag_ok=False)); pg.click('#local'); pg.wait_for_timeout(300); chk('ignored processLocally flag refused',('忽略' in pg.inner_text('#log')) ); ctx.close()
    ctx,pg,errs=mk(b,stub('available',events="[['onerror',{error:'not-allowed'}]]")); pg.click('#local'); pg.wait_for_timeout(300); chk('error code explained','麦克风被拦截' in pg.inner_text('#log')); ctx.close()
    # mic denied
    ctx,pg,errs=mk(b,NOSR+"navigator.mediaDevices.getUserMedia=function(){return Promise.reject(Object.assign(new Error('x'),{name:'NotAllowedError'}))};"); pg.click('#mic'); pg.wait_for_timeout(300); chk('mic denied message','被拦截' in pg.inner_text('#micres')); ctx.close()
    # mobile
    ctx=b.new_context(viewport={'width':375,'height':700}); pg=ctx.new_page(); pg.add_init_script(NOSR); pg.goto(U); pg.wait_for_timeout(300)
    chk('mobile no horizontal scroll',pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); ctx.close()
    # real (unstubbed) headless Chromium must not crash on load, and must never call available() by itself
    ctx=b.new_context(); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    try: pg.goto(U); pg.wait_for_timeout(500); chk('real Chromium: page loads without crashing',pg.is_visible('#verdict') and not errs)
    except Exception as e: chk('real Chromium: page loads without crashing',False)
    ctx.close()
    # link from lesson page
    ctx=b.new_context(); pg=ctx.new_page(); pg.add_init_script(NOSR); pg.goto('http://localhost:8809/lesson.html'); pg.wait_for_timeout(500)
    chk('lesson links to voice check',pg.locator('a[href="voice-check.html"]').count()==1); ctx.close()
    b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
