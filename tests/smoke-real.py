# Loads every entry page in real, UNSTUBBED headless Chromium (native SpeechRecognition present) and fails if a tab crashes or throws on load.
import sys
from playwright.sync_api import sync_playwright
PAGES=['index.html','chinese.html','lesson.html','huaben.html','voice-check.html','games/panda-chef/index.html','games/voice-dragon/index.html','games/hanzi-kart/index.html','games/hanzi-treasure/index.html','cartoons/panda-supermarket/index.html','cartoons/supermarket-motion-demo/index.html','cartoons/supermarket-motion-premium/index.html','cartoons/supermarket-v4/index.html', 'world/index.html']
bad=0
with sync_playwright() as p:
    b=p.chromium.launch()
    for u in PAGES:
        ctx=b.new_context(viewport={'width':390,'height':800}); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        try:
            pg.goto('http://localhost:8810/'+u,timeout=20000); pg.wait_for_timeout(1200); pg.evaluate('document.title')
            r='ok' if not errs else 'JS errors: '+'; '.join(errs)[:120]
        except Exception as e: r='CRASH/'+type(e).__name__
        if r!='ok': bad+=1
        print(('PASS ' if r=='ok' else 'FAIL ')+u+' '+('' if r=='ok' else r)); ctx.close()
    b.close()
sys.exit(1 if bad else 0)
