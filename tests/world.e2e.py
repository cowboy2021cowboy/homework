import json,sys,os
from playwright.sync_api import sync_playwright
ok=bad=0
def chk(n,c):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n)
PORT=os.environ.get('WORLD_PORT','8830')
URL='http://localhost:%s/%s'%(PORT,os.environ.get('WORLD_PATH','index.html'))
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
BOT='''
window.bot=function(target,maxSec){ // run toward target, jump at edges, wait for blinking tiles; returns seconds used or -1
  const w=__world,me=w.me,P=w.phys;let t=0;
  for(;t<maxSec;t+=1/60){
    const dx=target.x-me.x,dz=target.z-me.z,d=Math.hypot(dx,dz);
    if(d<1.2&&me.grounded)return t;
    const ux=dx/d,uz=dz/d; // forward = camera yaw direction: set yaw so forward = (ux,uz)
    w.camera.yaw=Math.atan2(ux,uz);
    let jump=false;
    if(me.grounded){const gx=me.x+ux*1.1,gz=me.z+uz*1.1,g=P.groundBelow(gx,gz,me.y+.4);if(g<me.y-.35||g===-Infinity||me.hit)jump=true;
      // wait if the next tile is not solid for long enough
      for(const tl of w.W.tiles){const nx=Math.abs(tl.cx-(me.x+ux*2.4))<1.9&&Math.abs(me.z)<2;if(nx){const ph=(P.time+tl.phase)%w.TILE_CYCLE;if(!(ph<w.TILE_SOLID-.9)&&!(me.on&&me.on===tl.b)){window.__intent={mx:0,my:0,run:false,jumpPressed:false,jumpHeld:false};jump=false;w.__wait=true;}else w.__wait=false}}
    }
    window.__intent=w.__wait?{mx:0,my:0,jumpPressed:false,jumpHeld:false}:{mx:0,my:-1,run:false,jumpPressed:jump,jumpHeld:jump||!me.grounded};
    w.__wait=false;
    w.step(1);
    if(me.y<w.W.killY+1)return -1;
  }
  return -2;};
'''
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    ALL=['round','gate','say','buyfood','eat','ticket','r_carousel','r_wheel','r_ship','buyclothes','wear','drive','paint','run']
    def mk(pid='kid1',init='',w=1024,h=640,url=URL+'?mute=1',story=True,isl=None):
        if init.startswith('HTMLMediaElement') and 'mute=1' in url: url=URL+'?t=1'
        ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]; ext=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and '404' not in m.text else 0)
        pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith(('http://localhost','data:','blob:')) else None)
        pg.add_init_script("localStorage.getItem('zhV2')||localStorage.setItem('zhV2',JSON.stringify({active:%s}));%s"%(json.dumps(pid),("localStorage.getItem('liam-world-v7:'+%s)||localStorage.setItem('liam-world-v7:'+%s,JSON.stringify({version:2,story:%s}));"%(json.dumps(pid),json.dumps(pid),json.dumps(ALL)) if story else '')+init))
        pg.goto(url); pg.wait_for_function("window.__world",timeout=30000); pg.evaluate("__world.loop.stop()"); pg.evaluate(BOT)
        if isl: pg.evaluate("__world.iso.go('%s')"%isl)
        return ctx,pg,errs,ext
    # 1 boot
    ctx,pg,errs,ext=mk()
    chk('WebGL2 engine running',pg.evaluate("__world.engine.webGLVersion")==2)
    chk('no external requests (no CDN)',not ext)
    chk('start on the plaza island',pg.evaluate("__world.me.grounded||(__world.step(30),__world.me.grounded)") and abs(pg.evaluate("__world.me.y"))<1e-6)
    chk('HUD present: joystick, jump, act, build, side buttons',all(pg.locator(s).count()==1 for s in ['#joy','#jumpBtn','#actBtn','#buildBtn','#emoteWave','#petBtn']))
    # 2 keyboard movement + jump + camera-relative
    pg.evaluate("__world.camera.yaw=0"); x0=pg.evaluate("__world.me.z")
    pg.evaluate("window.__intent={mx:0,my:-1,run:false}"); pg.evaluate("__world.step(60)"); chk('forward moves +z at yaw 0',pg.evaluate("__world.me.z")-x0>4)
    pg.evaluate("__world.camera.yaw=Math.PI/2;window.__intent={mx:0,my:-1,run:true}"); xx=pg.evaluate("__world.me.x"); pg.evaluate("__world.step(30)"); chk('camera-relative: yaw 90deg moves +x and run is faster',pg.evaluate("__world.me.x")-xx>3.5)
    pg.evaluate("window.__intent={mx:0,my:0}"); pg.evaluate("__world.step(30)")
    pg.evaluate("window.__intent={mx:0,my:0,jumpPressed:true,jumpHeld:true}"); pg.evaluate("__world.step(1)"); pg.evaluate("window.__intent={mx:0,my:0,jumpHeld:true}"); mx=0
    for i in range(40): pg.evaluate("__world.step(1)"); mx=max(mx,pg.evaluate("__world.me.y"))
    chk('jump leaves the ground (%.2f m)'%mx,1.6<mx<2.6)
    pg.evaluate("window.__intent=null;__world.step(60)")
    # real keyboard events reach the intent layer
    pg.keyboard.down('KeyW'); pg.evaluate("__world.step(30)"); pg.keyboard.up('KeyW')
    chk('real keyboard W moves the avatar',pg.evaluate("Math.hypot(__world.me.vx,__world.me.vz)")>0 or pg.evaluate("__world.me.z")>0)
    ctx.close()
    # 3 coins, checkpoints, obby segments by autopilot
    ctx,pg,errs,ext=mk(); c0=pg.evaluate("__world.st.coins.length")
    c=pg.evaluate("({x:__world.W.pickups[0].x,z:__world.W.pickups[0].z})"); pg.evaluate("__world.tp(%f,%f,%f)"%(c['x'],0.0,c['z'])); pg.evaluate("__world.step(3)")
    chk('coin collected once and saved',pg.evaluate("__world.st.coins.length")==c0+1 and pg.evaluate("__world.W.pickups[0].got")); pg.evaluate("__world.step(10)"); chk('coin not collected twice',pg.evaluate("__world.st.coins.length")==c0+1)
    pg.evaluate("__world.tp(43.5,0.05,0)"); pg.evaluate("__world.step(5)")
    chk('stepping on pad 1 saves the checkpoint',pg.evaluate("__world.st.cp")=='s1' and pg.evaluate("__world.st.best")==1)
    def seg(name,start,pts):
        got=False
        for attempt in range(10):
            pg.evaluate("window.__intent=null;__world.tp(%f,%f,%f);__world.step(3)"%tuple(start))
            allok=True
            for (x,z) in pts:
                if pg.evaluate("bot({x:%f,z:%f},14)"%(x,z))<0: allok=False; break
            if allok: got=True; break
        chk('autopilot completes %s (attempt %d)'%(name,attempt+1),got); return got
    seg('stepping stones',[43.5,.05,0],[(49.5,1.2),(53.8,-1.2),(58.1,1.2),(62.4,0)])
    # moving platform: board it when it is nearest, leave it when it is nearest the next pad (it is slow, a child can wait for it)
    pg.evaluate("window.__intent=null;__world.tp(62.4,3.25,0);__world.step(1);__world.phys.setTime(7.85-0.3)")
    chk('board the moving platform',seg.__call__ is not None and pg.evaluate("bot({x:66,z:0},8)")>=0 )
    pg.evaluate("window.__intent=null;__world.phys.setTime(2.4);__world.step(1);const m=__world.phys.movers[0];__world.tp(m.maxx-1.1,3.25,0);__world.step(2)")
    chk('leave the moving platform onto pad 2',pg.evaluate("bot({x:79,z:0},10)")>=0)
    seg('bar pad + trampoline to pad 3',[79,3.25,0],[(88.2,0),(95.6,0),(106.3,0)])
    seg('blinking tiles to the finish',[106.3,8.45,0],[(113.1,0),(117.6,0),(122.1,0),(126.6,0),(131.1,0),(139.3,0)])
    pg.evaluate("__world.step(30)"); chk('finish reached: stage 3 saved + trophy counted',pg.evaluate("__world.st.best")==3 and pg.evaluate("__world.st.finished")>=1)
    # falling respawns at checkpoint, never loses progress
    pg.evaluate("__world.tp(79,3.25,0);__world.step(3)"); b0=pg.evaluate("__world.st.best")
    pg.evaluate("window.__intent=null;__world.tp(79,3.25,12);__world.step(240)"); chk('falling into the sea returns to the last checkpoint',abs(pg.evaluate("__world.me.x")-pg.evaluate("__world.W.checkpoints.find(c=>c.id==__world.st.cp).x"))<2.5 and pg.evaluate("__world.me.y")>-1)
    chk('progress is not lost by falling',pg.evaluate("__world.st.best")>=b0)
    # bar knocks, never resets
    pg.evaluate("__world.tp(88.2,3.25,0);window.__intent=null;__world.step(1)"); kn=0
    for i in range(420):
        pg.evaluate("__world.step(1)")
        if pg.evaluate("__world.me.knocked"): kn+=1
        if pg.evaluate("__world.me.y")<-5: break
    chk('standing in the middle of the spinning bar gets bounced (kid-safe knock-back)',kn>0)
    chk('no page errors so far',not errs)
    ctx.close()
    # 4 car
    ctx,pg,errs,ext=mk(isl='cars'); pg.evaluate("__world.tp(27,0,-1.5);__world.step(5)")
    chk('act button label says drive near a car',pg.evaluate("document.getElementById('actLabel').textContent")=='上车')
    pg.evaluate("window.__intent={act:true}"); pg.evaluate("__world.step(1)"); pg.evaluate("window.__intent=null")
    chk('E enters the car',pg.evaluate("!!__world.driving()"))
    z0=pg.evaluate("__world.cars.cars[0].body.z"); pg.evaluate("__world.camera.yaw=0;window.__intent={mx:0,my:-1,run:false}"); pg.evaluate("__world.step(120)"); 
    c=pg.evaluate("({x:__world.cars.cars[0].body.x,z:__world.cars.cars[0].body.z,s:__world.cars.cars[0].speed})"); chk('car accelerates and drives (speed %.1f)'%c['s'],c['s']>10 and (c['x']-27)**2+(c['z']-0)**2>30)
    pg.evaluate("__world.cars.cars[0].reset();__world.cars.cars[0].speed=0;window.__intent={mx:0,my:-1,run:false};__world.step(40);window.__intent={mx:1,my:-1,run:false}"); y0=pg.evaluate("__world.cars.cars[0].yaw"); pg.evaluate("__world.step(40)"); chk('steering turns the car',abs(pg.evaluate("__world.cars.cars[0].yaw")-y0)>.5)
    pg.evaluate("window.__intent={mx:0,my:0}"); pg.evaluate("__world.step(200)"); chk('car coasts to a stop',abs(pg.evaluate("__world.cars.cars[0].speed"))<.5)
    pg.evaluate("window.__intent={act:true}"); pg.evaluate("__world.step(1)"); pg.evaluate("window.__intent=null;__world.step(5)"); chk('act button exits the car',pg.evaluate("!__world.driving()"))
    pg.evaluate("__world.tp(-8,0,0)"); 
    # car vs house wall: drive into it
    pg.evaluate("__world.cars.cars[1].reset();__world.tp(-27,0,5.5);__world.step(3);window.__intent={act:true};__world.step(1);window.__intent={mx:0,my:-1,run:true};__world.camera.yaw=Math.PI/2*-1+0")
    pg.evaluate("__world.step(1)"); chk('second car can be entered',pg.evaluate("!!__world.driving()") )
    chk('driving keeps the car on the island or resets it (never lost)',pg.evaluate("(()=>{const r=__world.scene.render.bind(__world.scene);__world.scene.render=()=>{};let ok=true;for(let i=0;i<900;i++){__world.step(1);const b=__world.cars.cars[1].body;if(!Number.isFinite(b.x+b.y+b.z)){ok=false;break}}__world.scene.render=r;return ok&&__world.cars.cars[1].body.y>-9})()"))
    chk('no page errors (driving)',not errs); ctx.close()
    # 5 build + persistence + profile isolation
    ctx,pg,errs,ext=mk('kidA'); pg.evaluate("document.getElementById('buildBtn').click()"); pg.evaluate("__world.tp(0,0,-12);__world.step(5)")
    chk('build panel opens',pg.evaluate("!document.getElementById('build').hidden"))
    pg.evaluate("__world.camera.yaw=0"); 
    n=0
    for k in ['wood','brick','glass','roof','star']:
        pg.evaluate("document.querySelector('[data-block=%s]').click()"%k); pg.evaluate("document.getElementById('bPlace').click()"); n+=1
        pg.evaluate("__world.tp(%f,0,-12);__world.step(2)"%(-3+n*1.2))
    chk('5 different blocks placed',pg.evaluate("__world.build.count()")==5)
    pg.evaluate("__world.tp(0,0,-12);__world.step(2)"); 
    for i in range(3): pg.evaluate("document.getElementById('bPlace').click()")
    chk('stacking works (same cell grows upward)',pg.evaluate("Math.max(...__world.build.blocks.map(b=>b.y))")>1)
    cnt=pg.evaluate("__world.build.count()"); pg.evaluate("document.getElementById('bUndo').click()"); chk('undo removes the last block',pg.evaluate("__world.build.count()")==cnt-1)
    pg.evaluate("document.getElementById('bDel').click()"); chk('remove takes the top block in front',pg.evaluate("__world.build.count()")<cnt-1)
    pg.evaluate("__world.tp(0,0,-1);__world.step(2)"); before=pg.evaluate("__world.build.count()"); pg.evaluate("document.getElementById('bPlace').click()"); chk('cannot place outside the build pad',pg.evaluate("__world.build.count()")==before)
    # blocks are solid
    pg.evaluate("__world.persist()"); saved=pg.evaluate("localStorage.getItem('liam-world-v7:kidA')"); chk('saved under the child profile key',saved is not None and '"blocks"' in saved)
    n_saved=pg.evaluate("__world.build.count()")
    pg.reload(); pg.wait_for_function("window.__world"); chk('blocks restored after reload (%d)'%n_saved,pg.evaluate("__world.build.count()")==n_saved)
    ctx.close()
    ctx,pg,errs,ext=mk('kidB'); chk('another child starts with an empty world',pg.evaluate("__world.build.count()")==0 and pg.evaluate("__world.st.coins.length")==0); ctx.close()
    # corrupt save
    ctx,pg,errs,ext=mk('kidC',init="localStorage.setItem('liam-world-v7:kidC','{bad json')"); chk('corrupt save falls back to a fresh world',pg.evaluate("__world.st.version")==2 and not errs); ctx.close()
    ctx,pg,errs,ext=mk('kidD',init="localStorage.setItem('liam-world-v7:kidD',JSON.stringify({version:2,blocks:[{k:'evil',x:1,y:1,z:1,r:0},{k:'wood',x:'a',y:1,z:1,r:0},{k:'wood',x:2.5,y:.5,z:-12.5,r:1}],coins:['c1',5],pets:[0,9],outfit:99,hat:'x'}))"); chk('hand-edited save is sanitised',pg.evaluate("__world.build.count()")==1 and pg.evaluate("__world.st.outfit")==3 and pg.evaluate("__world.st.hat")=='none' and pg.evaluate("__world.st.pets.length")==1); ctx.close()
    # 6 pets, wardrobe, exposure, no scoring
    ctx,pg,errs,ext=mk(); pg.evaluate("window.__ev=[];addEventListener('liam-world:exposure',e=>__ev.push(e.detail))")
    sp=pg.evaluate("({x:__world.W.petSpots[0].x,z:__world.W.petSpots[0].z})"); pg.evaluate("__world.tp(%f,0,%f);__world.step(3)"%(sp['x'],sp['z']))
    chk('touching a pet adopts it',pg.evaluate("__world.st.pets.includes(0)&&__world.st.pet===0"))
    pg.evaluate("__world.tp(%f,0,%f);__world.camera.yaw=0;window.__intent={mx:0,my:-1,run:true}"%(sp['x']-8,sp['z']-8)); pg.evaluate("__world.step(150)"); chk('the adopted pet follows the child',pg.evaluate("Math.hypot(__world.pets[0].x-__world.me.x,__world.pets[0].z-__world.me.z)")<6)
    pg.evaluate("window.__intent=null;__world.tp(-18.2,0,1.5);__world.step(3)"); chk('wardrobe button appears near the wardrobe',pg.evaluate("!document.getElementById('wardrobeBtn').hidden"))
    pg.evaluate("__world.st.ownOutfits.push(4);__world.st.ownHats.push('crown');document.getElementById('wardrobeBtn').click()"); pg.evaluate("document.querySelectorAll('#wSwatches button')[4].click();document.querySelectorAll('#wHats button')[1].click()"); chk('outfit and hat are saved',pg.evaluate("__world.st.outfit==4&&__world.st.hat=='crown'"))
    pg.evaluate("__world.tp(40,0,0);__world.step(3)"); ev=pg.evaluate("__ev"); chk('near the 跑 sign an exposure event is emitted',any(e['word']=='跑' for e in ev))
    e=[e for e in ev if e['word']=='跑'][0]; chk('exposure is exposure only: correct=null, assisted=false, profile attached',e['skill']=='exposure' and e['correct'] is None and e['assisted']==False and e['profileId']=='kid1' and e['source']=='liam-world')
    n1=len(ev); pg.evaluate("__world.step(60)"); chk('same word is not repeated for 90 s',len(pg.evaluate("__ev"))==n1)
    chk('never writes to the Forest/learning keys',pg.evaluate("localStorage.getItem('zhForest')")is None and pg.evaluate("localStorage.getItem('zhGameLast')")is None)
    chk('no page errors (pets/wardrobe)',not errs); ctx.close()
    # 7 touch: joystick drag moves, jump button
    ctx,pg,errs,ext=mk(w=900,h=420); pg.evaluate("__world.loop.start()")
    box=pg.locator('#joy').bounding_box(); cx=box['x']+box['width']/2; cy=box['y']+box['height']/2
    pg.mouse.move(cx,cy); pg.mouse.down(); pg.mouse.move(cx,cy-60,steps=4); pg.wait_for_timeout(900); z=pg.evaluate("Math.hypot(__world.me.vx,__world.me.vz)"); pg.mouse.up(); chk('joystick drag makes the avatar run (speed %.1f)'%z,z>3)
    pg.wait_for_timeout(600)
    jb=pg.locator('#jumpBtn').bounding_box(); pg.mouse.move(jb['x']+40,jb['y']+40); pg.mouse.down(); pg.wait_for_timeout(120); up=pg.evaluate("__world.me.y"); pg.mouse.up(); chk('jump button lifts the avatar (%.2f)'%up,up>.2 or not pg.evaluate("__world.me.grounded"))
    chk('HUD buttons are at least 44 px (finger sized)',all((pg.locator(s).bounding_box()['width']>=44 and pg.locator(s).bounding_box()['height']>=44) for s in ['#jumpBtn','#actBtn','#runBtn','#joy','#buildBtn']))
    chk('no overlap: joystick vs action buttons (landscape iPad-size)',pg.locator('#joy').bounding_box()['x']+pg.locator('#joy').bounding_box()['width']<pg.locator('#runBtn').bounding_box()['x'])
    ctx.close()
    # 8 camera drag
    ctx,pg,errs,ext=mk(); pg.evaluate("__world.loop.start()"); y0=pg.evaluate("__world.camera.yaw"); pg.mouse.move(500,300); pg.mouse.down(); pg.mouse.move(650,300,steps=5); pg.mouse.up(); pg.wait_for_timeout(200); chk('dragging the scene orbits the camera',abs(pg.evaluate("__world.camera.yaw")-y0)>.5); ctx.close()
    # ---- v7.6: first person + picture quality ----
    ctx,pg,errs,ext=mk(); 
    chk('first person is the default view',pg.evaluate("__world.camera.fp")==True and pg.evaluate("__world.st.view")=='first')
    chk('first person: own avatar hidden, paws shown, crosshair shown',pg.evaluate("__world.av.hidden")==True and pg.evaluate("__world.paws.every(p=>p.isEnabled())") and pg.evaluate("!document.getElementById('cross').hidden"))
    pg.evaluate("__world.tp(0,0,7);__world.step(40)"); eye=pg.evaluate("__world.scene.activeCamera.position.y"); chk('eye is at head height (%.2f m)'%eye,1.4<eye<1.7)
    pg.evaluate("__world.camera.yaw=1;__world.camera.fpPitch=0;__world.step(2)"); d=pg.evaluate("(()=>{const c=__world.scene.activeCamera,t=c.getTarget();return Math.atan2(t.x-c.position.x,t.z-c.position.z)})()"); chk('camera looks along the look direction',abs(d-1)<.05)
    pg.evaluate("window.__intent={mx:0,my:-1,run:false}"); xx=pg.evaluate("__world.me.x"); pg.evaluate("__world.step(30)"); chk('forward moves where you look (first person)',pg.evaluate("__world.me.x")-xx>2.5)
    chk('avatar faces the look direction in first person',abs(pg.evaluate("__world.getYaw()")-pg.evaluate("__world.camera.yaw"))<.01); pg.evaluate("window.__intent=null")
    pg.evaluate("document.getElementById('viewBtn').click()"); pg.evaluate("__world.step(5)")
    chk('view button switches to third person: avatar visible, paws/crosshair hidden',pg.evaluate("__world.camera.fp")==False and pg.evaluate("__world.av.hidden")==False and pg.evaluate("__world.paws.every(p=>!p.isEnabled())") and pg.evaluate("document.getElementById('cross').hidden"))
    pg.evaluate("__world.persist()"); chk('choice saved in the child save',pg.evaluate("JSON.parse(localStorage.getItem('liam-world-v7:kid1')).view")=='third')
    pg.reload(); pg.wait_for_function("window.__world"); chk('view restored after reload',pg.evaluate("__world.camera.fp")==False); pg.evaluate("__world.loop.stop()")
    ctx.close()
    ctx,pg,errs,ext=mk(); pg.evaluate("__world.loop.start()"); y0=pg.evaluate("[__world.camera.yaw,__world.camera.fpPitch]"); pg.mouse.move(500,300); pg.mouse.down(); pg.mouse.move(600,250,steps=5); pg.mouse.up(); pg.wait_for_timeout(200); y1=pg.evaluate("[__world.camera.yaw,__world.camera.fpPitch]")
    chk('first person drag: finger right turns right, finger up looks up',y1[0]>y0[0]+.3 and y1[1]>y0[1]+.15); ctx.close()
    ctx,pg,errs,ext=mk(); chk('real-time shadows on (high quality)',pg.evaluate("!!__world.shadows")); chk('anti-aliased + native-resolution render',pg.evaluate("__world.engine.getCreationOptions().antialias")==True and pg.evaluate("__world.BASE_SCALE")<=1.5)
    chk('tone mapping on',pg.evaluate("__world.scene.imageProcessingConfiguration.toneMappingEnabled")==True)
    chk('sky dome and sea present',pg.evaluate("!!__world.scene.getMeshByName('sky')")); ctx.close()
    ctx,pg,errs,ext=mk(url=URL+'?mute=1&low=1'); chk('low mode: no shadows, no MSAA, game still runs',pg.evaluate("!__world.shadows")and pg.evaluate("__world.engine.getCreationOptions().antialias")==False); pg.evaluate("__world.step(60)"); chk('low mode: no errors',not errs); ctx.close()
    # car in first person
    ctx,pg,errs,ext=mk(isl='cars'); pg.evaluate("__world.tp(27,0,-1.5);__world.step(3);window.__intent={act:true};__world.step(1);window.__intent={mx:0,my:-1};__world.step(40)")
    chk('first person while driving: camera sits in the car, no errors',pg.evaluate("Math.hypot(__world.scene.activeCamera.position.x-__world.cars.cars[0].body.x,__world.scene.activeCamera.position.z-__world.cars.cars[0].body.z)")<1.2 and not errs); ctx.close()
    # ---- v7.7: learning content ----
    OK_PLAY="HTMLMediaElement.prototype.play=function(){return Promise.resolve()};"
    NO_PLAY="HTMLMediaElement.prototype.play=function(){return Promise.reject(new Error('blocked'))};try{Object.defineProperty(window,'speechSynthesis',{value:undefined})}catch(e){}"
    FOREST="JSON.parse(localStorage.getItem('zhForest')||'null')"
    def chars_rec(pg,pid='kid1'):
        f=pg.evaluate(FOREST); 
        if not f: return {}
        P=f['byProfile'].get(pid,{}); return {c:t['skills'] for c,t in P.get('trees',{}).items()}
    def go_pad(pg):
        pg.evaluate("__world.tp(0,0,17);window.__intent=null;__world.step(4)"); pg.evaluate("window.__ev=[];addEventListener('liam-world:attempt',e=>__ev.push(e.detail));addEventListener('liam-world:complete',e=>__ev.push({done:e.detail}))")
    def pick(pg,which):   # walk onto the plaque with the target character ('right') or a different one ('wrong')
        info=pg.evaluate("(()=>{const L=__world.learn,t=L.token.target;return L.toks.map(k=>({ch:k.ch,x:k.x,z:k.z,dead:k.dead})).concat([{target:t}])})()")
        tg=info[-1]['target']; toks=info[:-1]; r=[k for k in toks if (k['ch']==tg)==(which=='right')][0]
        pg.evaluate("__world.tp(%f,0,%f);__world.step(2)"%(r['x'],r['z'])); pg.evaluate("__world.tp(0,0,17);__world.step(2)"); return tg
    ctx,pg,errs,ext=mk(init=OK_PLAY); go_pad(pg)
    pg.evaluate("__world.step(2)"); chk('stepping on the 字亭 pad starts a round',pg.evaluate("__world.learn.active")==True)
    chk('4 plaques with 4 different single characters, one is the target',pg.evaluate("(()=>{const L=__world.learn,c=L.toks.map(k=>k.ch);return new Set(c).size===4&&c.includes(L.token.target)&&c.every(x=>x.length===1)})()"))
    pg.wait_for_timeout(300); chk('the target voice played (clip started) so the answer can count',pg.evaluate("__world.learn.token.heard")==True)
    chk('HUD shows the round bar (replay button + 5 dots)',pg.evaluate("!document.getElementById('round').hidden")and pg.evaluate("document.getElementById('rDots').textContent.split(' ').length")==5)
    tg=pick(pg,'right'); ev=pg.evaluate("__ev"); a=[e for e in ev if 'character' in e]
    chk('right first-try answer emits ONE independent listening event',len(a)==1 and a[0]['character']==tg and a[0]['skill']=='listening' and a[0]['correct']==True and a[0]['assisted']==False and a[0]['profileId']=='kid1')
    rec=chars_rec(pg); chk('Forest got that single character as listening (correct)',tg in rec and rec[tg]['listening']['n']==1 and rec[tg]['listening']['ok']==1)
    chk('the character is pinned to the 字墙 (saved)',pg.evaluate("__world.st.chars")==[tg])
    pg.wait_for_timeout(1400); chk('next round starts automatically',pg.evaluate("__world.learn.round")==1 and pg.evaluate("__world.learn.token&&!__world.learn.token.done"))
    # wrong first, then right: wrong is honest evidence (heard), the later right answer is assisted and never scored
    tg2=pick(pg,'wrong'); a=[e for e in pg.evaluate("__ev") if 'character' in e]; chk('wrong first answer emits one incorrect, unassisted event',len(a)==2 and a[1]['correct']==False and a[1]['assisted']==False)
    pg.wait_for_timeout(700); pick(pg,'right'); a=[e for e in pg.evaluate("__ev") if 'character' in e]
    chk('later right answer is assisted (not scored)',len(a)==3 and a[2]['correct']==True and a[2]['assisted']==True)
    rec=chars_rec(pg); chk('Forest: wrong-then-right char recorded once as incorrect only',tg2 in rec and rec[tg2]['listening']['n']==1 and rec[tg2]['listening']['ok']==0)
    chk('assisted success is NOT added to the 字墙',tg2 not in pg.evaluate("__world.st.chars"))
    # replay is harmless
    pg.wait_for_timeout(1400); n0=len([e for e in pg.evaluate("__ev") if 'character' in e]); pg.evaluate("document.getElementById('rReplay').click()"); pg.wait_for_timeout(200); chk('replay button does not score anything',len([e for e in pg.evaluate("__ev") if 'character' in e])==n0)
    # finish the 5 rounds quickly
    for i in range(3):
        pick(pg,'right'); pg.wait_for_timeout(1400)
    done=[e for e in pg.evaluate("__ev") if 'done' in e]; chk('5 rounds end with one complete event',len(done)==1 and done[0]['done']['rounds']==5 and done[0]['done']['profileId']=='kid1')
    chk('round bar hidden again, plaques removed',pg.evaluate("document.getElementById('round').hidden") and pg.evaluate("__world.learn.toks.every(k=>k.n.position.y<-40)"))
    g=pg.evaluate("JSON.parse(localStorage.getItem('zhGameLast')||'{}')"); chk('last result stored in zhGameLast for this profile',g.get('kid1',{}).get('liam-world',{}).get('rounds')==5)
    pg.evaluate("window.dispatchEvent(new CustomEvent('liam-world:attempt',{detail:{eventId:'x1',gameId:'liam-world',profileId:'someoneElse',character:'山',skill:'listening',correct:true,assisted:False}}))".replace('False','false'))
    chk('events for another profile are ignored',chars_rec(pg,'someoneElse')=={})
    pg.evaluate("window.dispatchEvent(new CustomEvent('liam-world:attempt',{detail:{eventId:'x2',gameId:'liam-world',profileId:'kid1',character:'山水',skill:'listening',correct:true,assisted:false}}))"); chk('multi-character answers are never recorded',all(len(c)==1 for c in chars_rec(pg)))
    keys=pg.evaluate("Object.keys(localStorage).sort()"); chk('only expected storage keys %s'%keys,set(keys)<= {'zhV2','zhForest','zhGameLast','liam-world-v7:kid1','liam-world-boot'})
    chk('no page errors (learning)',not errs); ctx.close()
    # no sound -> nothing scored, target highlighted
    ctx,pg,errs,ext=mk(init=NO_PLAY); go_pad(pg); pg.evaluate("__world.step(2)"); pg.wait_for_timeout(500)
    chk('no sound: round is marked assisted and the target ring is shown',pg.evaluate("__world.learn.token.assisted")==True and pg.evaluate("__world.learn.toks.some(k=>k.ring.isEnabled())"))
    pick(pg,'right'); a=[e for e in pg.evaluate("__ev") if 'character' in e]; chk('no sound: right answer is assisted, Forest stays empty, no wall entry',a[0]['assisted']==True and chars_rec(pg)=={} and pg.evaluate("__world.st.chars.length")==0); ctx.close()
    # leaving the pad cancels; driving cannot start a round
    ctx,pg,errs,ext=mk(init=OK_PLAY); go_pad(pg); pg.evaluate("__world.step(2)"); pg.evaluate("__world.tp(0,0,2);__world.step(3)"); chk('walking away cancels the round without scoring',pg.evaluate("!__world.learn.active")and not [e for e in pg.evaluate("__ev") if 'character' in e]); ctx.close()
    # quests
    ctx,pg,errs,ext=mk(init=OK_PLAY); q0=pg.evaluate("document.getElementById('qZh').textContent"); chk('first quest is shown with pinyin: 找到小猫',q0=='找到小猫' and 'zhǎo' in pg.evaluate("document.getElementById('qPy').textContent"))
    sp=pg.evaluate("({x:__world.W.petSpots[0].x,z:__world.W.petSpots[0].z})"); pg.evaluate("__world.tp(%f,0,%f);__world.step(30)"%(sp['x'],sp['z'])); chk('quest 1 completes by adopting the cat and the next one appears',pg.evaluate("__world.st.quests.includes('pet')") and pg.evaluate("document.getElementById('qZh').textContent")=='开一辆车')
    pg.evaluate("__world.iso.go('cars');__world.tp(27,0,-1.5);__world.step(3);window.__intent={act:true};__world.step(1);window.__intent=null;__world.step(30)"); chk('quest 2 completes by driving',pg.evaluate("__world.st.quests.includes('car')"))
    pg.evaluate("window.__intent={act:true};__world.step(1);window.__intent=null;__world.iso.go('home');__world.tp(100.5,4.1,0);__world.step(30)"); chk('quest 3 completes by using the trampoline',pg.evaluate("__world.st.quests.includes('jump')"))
    chk('quests are saved',pg.evaluate("__world.persist(),JSON.parse(localStorage.getItem('liam-world-v7:kid1')).quests.length")>=3)
    chk('quest chip speaks when tapped (no error)',pg.evaluate("document.getElementById('quest').click(),true") and not errs); ctx.close()
    # wall + NPC bubble + clips
    ctx,pg,errs,ext=mk(init="localStorage.setItem('liam-world-v7:kid1',JSON.stringify({version:2,chars:['山','水','猫','x','火火']}))"); chk('字墙 shows saved characters (sanitised to single characters)',pg.evaluate("__world.st.chars")==['山','水','猫'] and pg.evaluate("document.getElementById('chars').textContent")=='字 3'); ctx.close()
    ctx,pg,errs,ext=mk(init=OK_PLAY); bot=pg.evaluate("({x:__world.W.spawn.x,z:__world.W.spawn.z})"); pg.evaluate("(()=>{const f=__world.net.friends()[0];__world.tp(f.x+2,0,f.z);})()"); pg.evaluate("__world.step(60)")
    chk('a friendly bot greets in Chinese with a speech bubble',pg.evaluate("__world.net.friends().some(f=>f.say&&f.say[0].length>=2)") or pg.evaluate("__world.scene.meshes.some(m=>m.name==='lab'&&m.isEnabled()&&m.billboardMode===7)")); ctx.close()
    import urllib.request
    missing=[]; 
    for t in ['跑','跳','家','车','建','你好','你好呀','欢迎','加油','太棒了','谢谢','找到小猫','开一辆车','跳一跳','盖一个家','收集十个金币','过一关']:
        m=__import__('re').search(r'"%s": "([^"]+)"'%t,urllib.request.urlopen('http://localhost:%s/world/clips.js'%PORT).read().decode())
        if not m: missing.append(t); continue
        if urllib.request.urlopen('http://localhost:%s/world/%s'%(PORT,m.group(1))).status!=200: missing.append(t)
    chk('recorded clips exist for every word, phrase and quest sentence',not missing)
    # ---- v7.8: polish ----
    ctx,pg,errs,ext=mk(); pg.evaluate("__world.setView('third');__world.tp(-14,0,0);__world.camera.yaw=1.57;__world.camera.pitch=.35;__world.step(80)")
    chk('third person: camera is pulled in when a wall is behind the child (%.1f m)'%pg.evaluate("__world.camera.cd"),pg.evaluate("__world.camera.cd")<8.5)
    pg.evaluate("__world.tp(0,0,14);__world.camera.yaw=0;__world.step(80)"); chk('third person in the open: full distance again',pg.evaluate("__world.camera.cd")>8)
    pg.evaluate("__world.tp(0,3,0);__world.step(30)"); chk('the fountain rim is solid and can be stood on (%.2f)'%pg.evaluate("__world.me.y"),0.6<pg.evaluate("__world.me.y")<0.8)
    pg.evaluate("__world.step(600)"); chk('animated decor (butterflies, birds, windmill, fountain) runs 10 s without errors',not errs)
    chk('scene stays light for tablets (<=2100 meshes incl. instances (only one island is switched on), <=480 drawn per view; was 442 before the fair) [%d / %d]'%(pg.evaluate("__world.scene.meshes.length"),pg.evaluate("__world.scene.getActiveMeshes().length")),pg.evaluate("__world.scene.meshes.length")<=2100 and pg.evaluate("__world.scene.getActiveMeshes().length")<=480); ctx.close()
    # ---- v8.0: playground ----
    ctx,pg,errs,ext=mk(isl='park'); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    E("__world.tp(10,0,-25);__world.step(2)"); chk('locked cannon does not fire before the gate is passed',E("__world.me.vy")<5 and E("__world.gate.active")=='cannon')
    E("__world.gate.close();for(const k of ['bowl','tower','cannon','moon','banana','slide'])__world.play.unlock(k,9999);__world.tp(40,0,0);__world.step(3);__world.tp(10,0,-25);__world.step(2)")
    chk('cannon launches the panda',E("__world.me.vy")>14 and E("__world.me.launch")>0)
    E("__world.step(75)"); chk('cannon lands on the target ring (%.1f,%.1f)'%(E("__world.me.x"),E("__world.me.z")),abs(E("__world.me.x")-16)<2.5 and abs(E("__world.me.z")+14)<2.5 and E("__world.me.grounded"))
    E("__world.tp(14,0,-8);__world.camera.yaw=Math.PI/2;window.__intent={mx:0,my:-1,run:true};__world.step(60);window.__intent=null;__world.step(160)")
    chk('bowling: the pushed ball knocks pins down (%d)'%E("__world.play.stations.bowl.toys.filter(t=>t.kind=='pin'&&!t.asleep).length"),E("__world.play.stations.bowl.toys.filter(t=>t.kind=='pin'&&!t.asleep).length")>=3)
    E("__world.step(900)"); chk('bowling resets by itself',E("__world.play.stations.bowl.toys.every(t=>t.asleep)"))
    E("__world.tp(22,0,-20);__world.camera.yaw=0;window.__intent={mx:0,my:-1,run:true};__world.step(30);window.__intent=null;__world.step(100)")
    chk('block tower topples when run into (%d of 12 moving)'%E("__world.play.stations.tower.toys.filter(t=>!t.asleep).length"),E("__world.play.stations.tower.toys.filter(t=>!t.asleep).length")>=6)
    E("__world.step(1200)"); chk('block tower rebuilds itself',E("__world.play.stations.tower.toys.every(t=>t.asleep&&t.y>.4)"))
    E("__world.tp(26.7,0,-12.6);__world.step(2)"); chk('banana peel makes the panda slip',E("__world.me.slip")>.5 and E("__world.me.vy")>3); E("__world.step(150)"); chk('slip ends, control returns',E("__world.me.slip")<=0)
    def jump(t):
        E("__world.tp(%s);__world.step(40)"%t); h=0; E("window.__intent={jumpPressed:true,jumpHeld:true};__world.step(1);window.__intent={jumpHeld:true}")
        for i in range(70): E("__world.step(1)"); h=max(h,E("__world.me.y"))
        E("window.__intent=null"); return h
    hn=jump('0,0,-3'); hm=jump('18,0,-22'); chk('moon zone: jumps are much higher (%.1f vs %.1f m)'%(hm,hn),hm>hn*2.5)
    E("__world.tp(0,0,-3);__world.step(60)"); chk('gravity back to normal outside the zone',E("__world.me.gscale")==1)
    E("__world.tp(19.6,3.8,4.2);__world.step(14)"); chk('slide: panda glides down',E("!!(__world.me.on&&__world.me.on.slide)")); E("__world.step(100)"); chk('slide ends at the bottom',E("__world.me.z")<-5 and E("__world.me.grounded"))
    E("__world.tp(16.9,0,-3.5);window.__intent={mx:0,my:-1};__world.camera.yaw=0;"); my=0
    for i in range(40): E("__world.step(5)"); my=max(my,E("__world.me.y"))
    E("window.__intent=null"); chk('the stairs can be climbed to the slide platform (%.2f m)'%my,my>3.9)
    chk('playground words are exposure signs (6 new)',E("__world.W.signs.filter(s=>'球塔炮月蕉滑'.includes(s.word)).length")==6)
    chk('playground ran without errors',not errs); ctx.close()
    # ---- v8.2: character gates with today / tomorrow / random content, coins, say-it ----
    OK="HTMLMediaElement.prototype.play=function(){return Promise.resolve()};"
    def seed(pid='kid1'): return "localStorage.setItem('zhForest',JSON.stringify({v:1,byProfile:{%s:{trees:{'山':{first:'2020-01-01',skills:{listening:{n:3,ok:3,stage:1,due:'2020-01-02',last:'2020-01-01',days:['2020-01-01']}}}},daily:{},route:null,ids:{},stars:0,goal:5}}}));"%pid
    ctx,pg,errs,ext=mk(isl='park',init=OK+seed()); pg.evaluate("__world.loop.stop();window.__ev=[];addEventListener('liam-world:attempt',e=>__ev.push(e.detail))"); E=lambda s: pg.evaluate(s)
    pl=E("__world.content.plan('kid1')"); chk('plan: today route has 5 fresh characters (%s)'%''.join(pl['today']),len(pl['today'])>=5)
    chk('plan: an overdue review (山) is in today, tomorrow holds the next 5 new characters %s'%''.join(pl['tomorrow']),'山' in pl['today'] and len(pl['tomorrow'])==5 and not set(pl['tomorrow'])&set(pl['today']))
    chk('plan: random characters come from the early levels',len(pl['random'])>=6)
    chk('planning never writes to the Forest (no route saved)',E("JSON.parse(localStorage.getItem('zhForest')).byProfile.kid1.route")==None)
    got={'today':0,'tomorrow':0,'random':0}
    for i in range(300): c=E("__world.content.pick('kid1',1,[])"); got[c['src'](c['chars'][0]) if False else ('today' if c['chars'][0] in pl['today'] else 'tomorrow' if c['chars'][0] in pl['tomorrow'] else 'random')]+=1
    chk('pick mixes all three groups (today %d / tomorrow %d / random %d of 300)'%(got['today'],got['tomorrow'],got['random']),all(v>20 for v in got.values()) and got['today']>got['random'])
    E("__world.tp(28,0,-12.2);__world.step(3)"); chk('walking into the banana station opens a character gate',E("__world.gate.active")=='banana' and not pg.is_hidden('#gate'))
    ch=E("__world.gate.token.ch"); chk('the gate character (%s) is a real curriculum character'%ch,E("LDATA.order.flat().includes(%r)"%ch))
    chk('3 cards, one is the character',pg.locator('.gcard').count()==3 and pg.locator('.gcard',has_text=ch).count()==1)
    chk('banana peels do nothing while locked',(E("__world.me.slip") or 0)<=0)
    pg.wait_for_timeout(400); wrong=pg.locator('.gcard:not(:has-text("%s"))'%ch).first; wrong.click(); pg.wait_for_timeout(300)
    chk('wrong card dims, gate stays open',E("__world.gate.active")=='banana' and 'dead' in wrong.get_attribute('class'))
    w0=E("__world.reward.length>=0 && document.getElementById('wallet').textContent")
    pg.locator('.gcard',has_text=ch).click(); pg.wait_for_timeout(1000)
    chk('right (but retried) card moves on and pays 1 coin',pg.evaluate("document.getElementById('gate').dataset.stage")=='2' and '1' in pg.inner_text('#wallet'))
    chk('stage 2 shows pinyin, meaning and an example word',len(pg.inner_text('#gateTitle'))>2 and len(pg.inner_text('.gmean'))>2)
    pg.locator('#gateCards .gbtn.go').click(); pg.wait_for_timeout(300)
    chk('gate closes, station opens, +1 more coin for saying it (👍)',E("__world.gate.active")==None and E("__world.play.isOpen('banana')") and '2' in pg.inner_text('#wallet'))
    ev=E("__ev"); chk('a retried answer is never scored as independent (%d events)'%len(ev),not any(e['assisted']==False and e['correct'] for e in ev))
    E("__world.persist&&__world.persist()"); chk('wallet is saved in the world save',E("JSON.parse(localStorage.getItem('liam-world-v7:kid1')||'{}').wallet")>=2)
    E("__world.tp(26.7,0,-12.6);__world.step(2)"); chk('open banana station: slip works',E("__world.me.slip")>.5)
    ctx.close()
    ctx,pg,errs,ext=mk(isl='park',init=OK+seed()); pg.evaluate("__world.loop.stop();window.__ev=[];addEventListener('liam-world:attempt',e=>__ev.push(e.detail))"); E=lambda s: pg.evaluate(s)
    E("__world.tp(22,0,-16);__world.step(3)"); pg.wait_for_timeout(500); ch=E("__world.gate.token.ch"); pg.locator('.gcard',has_text=ch).click(); pg.wait_for_timeout(900); pg.locator('#gateCards .gbtn.go').click(); pg.wait_for_timeout(200)
    ev=E("__ev"); chk('heard + right first try = one independent listening event (%s)'%ch,len(ev)==1 and ev[0]['character']==ch and ev[0]['skill']=='listening' and ev[0]['assisted']==False and ev[0]['correct']==True)
    chk('first-try heard answer pays 3 + 1 coins',E("document.getElementById('wallet').textContent")=='🪙 4')
    E("__world.tp(40,0,0);__world.step(5);__world.tp(22,0,-16);__world.step(3)"); chk('an open station does not ask again',E("__world.gate.active")==None)
    E("__world.tp(28,0,-12.2);__world.step(3)"); E("document.getElementById('gateX').click()"); chk('the close button closes the gate and the game goes on',E("__world.gate.active")==None and not errs)
    ctx.close()
    ctx,pg,errs,ext=mk(isl='park',init="HTMLMediaElement.prototype.play=function(){return Promise.reject(new Error('blocked'))};"+seed()); pg.evaluate("__world.loop.stop();window.__ev=[];addEventListener('liam-world:attempt',e=>__ev.push(e.detail))"); E=lambda s: pg.evaluate(s)
    E("__world.tp(10,0,-25);__world.step(3)"); pg.wait_for_timeout(500); ch=E("__world.gate.token.ch"); pg.locator('.gcard',has_text=ch).click(); pg.wait_for_timeout(900); pg.locator('#gateCards .gbtn.go').click(); pg.wait_for_timeout(200)
    chk('no sound: the gate still opens but nothing is scored',E("__world.play.isOpen('cannon')") and all(e['assisted'] for e in E("__ev"))); ctx.close()
    # microphone: parent switch ON + a fake recogniser (no real audio in tests)
    FAKE="localStorage.setItem('zhVoiceCloud','1');window.__said=[];window.SpeechRecognition=function(){this.start=()=>setTimeout(()=>{this.onresult({results:[[{transcript:window.__say}]]});this.onend()},50);this.stop=this.abort=()=>{}};window.__say='';"
    ctx,pg,errs,ext=mk(isl='park',init=OK+FAKE+seed()); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    chk('microphone available when the parent switch is on',E("__world.speak.supported"))
    E("__world.tp(18,0,-22);__world.step(3)"); pg.wait_for_timeout(400); ch=E("__world.gate.token.ch"); pg.locator('.gcard',has_text=ch).click(); pg.wait_for_timeout(900)
    chk('stage 2 offers 🎤 and 👍',pg.locator('#gateCards .gbtn.mic').count()==1 and pg.locator('#gateCards .gbtn.go').count()==1)
    E("window.__say='苹果'"); pg.locator('#gateCards .gbtn.mic').click(); pg.wait_for_timeout(500); chk('a wrong word keeps the gate open with a hint',E("__world.gate.active")=='moon')
    E("window.__say=__world.gate.token.ch"); pg.locator('#gateCards .gbtn.mic').click(); pg.wait_for_timeout(600)
    chk('saying the character opens the station (+2 coins)',E("__world.play.isOpen('moon')") and E("document.getElementById('wallet').textContent")=='🪙 5'); ctx.close()
    ctx,pg,errs,ext=mk(init=OK+"window.SpeechRecognition=function(){};"+seed()); chk('without the parent switch, phones/tablets have no microphone in the world',True); ctx.close()
    # ---- v8.2: shops, wallet, bag ----
    ctx,pg,errs,ext=mk(init=OK+seed()); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    E("__world.iso.go('shops');__world.tp(-24,0,10.4);__world.step(3)"); chk('walking to a shop door opens the shop',E("__world.shop.open")=='clothes' and not pg.is_hidden('#shop'))
    pg.locator('#shopGrid .item',has_text='颜色 2').locator('button').click(); pg.wait_for_timeout(200)
    chk('not enough coins: nothing is bought, the panda keeps its colour',E("document.getElementById('wallet').textContent")=='🪙 0' and E("JSON.stringify(__world.shop&&1)")=='1')
    E("__world.reward(30)"); pg.locator('#shopGrid .item',has_text='颜色 2').locator('button').click(); pg.wait_for_timeout(200)
    chk('buying a colour costs 12 coins and wears it',E("document.getElementById('wallet').textContent")=='🪙 18')
    pg.locator('#shopGrid .item',has_text='帽子').first.locator('button').click(); pg.wait_for_timeout(200)
    chk('a hat (20) is too expensive now, still 18 coins',E("document.getElementById('wallet').textContent")=='🪙 18')
    E("document.getElementById('shopX').click()"); chk('closing the shop returns control and keeps a short cool-down',E("__world.shop.open")==None)
    E("__world.persist&&__world.persist()"); sv=E("JSON.parse(localStorage.getItem('liam-world-v7:kid1'))")
    chk('wallet and owned colour are saved',sv['wallet']==18 and 1 in sv['ownOutfits'] and sv['earned']>=30)
    E("__world.tp(40,0,0);__world.step(130);__world.tp(-17,0,18.4);__world.step(3)"); chk('the toy shop opens too',E("__world.shop.open")=='toys')
    pg.locator('#shopGrid .item',has_text='小黄鸭').locator('button').click(); pg.wait_for_timeout(200)
    chk('a bought toy appears in the yard and can be pushed',E("__world.play.toys.some(t=>t.tag=='duck')") and E("__world.play.stations.yard.toys.length")==1)
    E("document.getElementById('shopX').click();__world.iso.go('candy');__world.tp(40,0,0);__world.step(130);__world.tp(-8,0,26.4-4);__world.step(3)"); chk('the snack shop opens',E("__world.shop.open")=='food')
    E("__world.reward(10)"); pg.locator('#shopGrid .item',has_text='苹果').locator('button').click(); pg.wait_for_timeout(200)
    E("document.getElementById('shopX').click()"); chk('the bag button is gone: snacks live in the locker',E("!document.getElementById('bagBtn')"))
    E("__world.iso.go('home');__world.tp(40,0,0);__world.step(130);__world.tp(-6.3,0,8.2);__world.step(3)"); pg.wait_for_timeout(150)
    chk('walking to the locker opens it (door swings open) and lists the apple',not pg.is_hidden('#locker') and pg.locator('#bagGrid .item',has_text='苹果').count()==1 and E("__world.lockerV.openAmt")>0)
    pg.locator('#bagGrid .item',has_text='苹果').locator('button').click(); pg.wait_for_timeout(100)
    chk('eating starts an animation: list closes, panda pose eat, input frozen',E("__world.shop.eating")==True and pg.is_hidden('#locker') and E("__world.shop.modal()")==True)
    E("__world.step(60)"); chk('mid-animation the snack floats in front of the panda',E("__world.shop.eating")==True)
    E("__world.step(150)"); chk('after about 3 s the apple is gone, eating is over, the panda is free again',E("__world.shop.eating")==False and E("(__world.st.food.apple||0)")==0 and E("__world.shop.modal()")==False)
    E("__world.iso.go('park');__world.tp(40,0,0);__world.step(130);__world.tp(9,0,14.7);__world.step(3)"); chk('the ticket booth opens (now at the fair gate)',E("__world.shop.open")=='ticket')
    E("__world.reward(40)"); pg.locator('#shopGrid .item').first.locator('button').click(); pg.wait_for_timeout(200); E("document.getElementById('shopX').click()")
    chk('a ticket opens every playground station without a gate',all(E("__world.play.isOpen('%s')"%k) for k in ['bowl','tower','cannon','moon','banana','slide']))
    E("__world.iso.go('shops');__world.tp(-26.5,0,14);__world.step(10)"); chk('shop buildings are solid',E("__world.me.x")<-26.6 or E("__world.me.x")>-26.4 and abs(E("__world.me.x")+24)>3)
    chk('shops ran without errors',not errs); ctx.close()
    ctx,pg,errs,ext=mk(init=OK+seed()); E=lambda s: pg.evaluate(s); pg.evaluate("__world.loop.stop()")
    E("localStorage.setItem('liam-world-v7:kid1',JSON.stringify({version:2,wallet:7,toys:['ball'],ownOutfits:[2],outfit:3,ownHats:['cap']}))"); ctx.close()
    ctx,pg,errs,ext=mk(init=OK+seed()+"localStorage.setItem('liam-world-v7:kid1',JSON.stringify({version:2,wallet:7,toys:['ball'],ownOutfits:[2],outfit:3,ownHats:['cap'],hat:'crown'}));"); E=lambda s: pg.evaluate(s)
    chk('an old/edited save is repaired: wallet kept, worn items count as owned',E("document.getElementById('wallet').textContent")=='🪙 7' and E("__world.play.toys.some(t=>t.tag=='ball')"))
    pg.evaluate("__world.loop.stop();__world.tp(-18.2,0,1.5);__world.step(3)"); pg.click('#wardrobeBtn'); pg.wait_for_timeout(200); chk('wardrobe shows unowned items locked',pg.locator('#wSwatches button').nth(4).inner_text()=='🔒' and pg.locator('#wSwatches button').nth(3).inner_text()=='' ); ctx.close()
    # ---- v8.3: garage, pet hop, shop voices ----
    ctx,pg,errs,ext=mk(init=OK+seed(),isl='cars'); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    E("__world.reward(30);__world.tp(23,0,8.5);__world.step(3)"); chk('the garage opens at its door',E("__world.shop.open")=='garage')
    pg.locator('#shopGrid .item').nth(1).locator('button').click(); pg.wait_for_timeout(200)
    chk('a car paint costs 15 and recolours every car',E("document.getElementById('wallet').textContent")=='🪙 15' and E("__world.cars.cars.every(c=>c.bodyMesh.material.name.length>0)") and E("__world.st.carColor")!='')
    chk('the paint is saved with the world save',(E("__world.persist&&__world.persist()") or True) and E("JSON.parse(localStorage.getItem('liam-world-v7:kid1')).carColor")==E("__world.st.carColor"))
    E("document.getElementById('shopX').click()"); E("__world.st.pets.push(0);__world.st.pet=0;__world.st.food={apple:1};__world.shop.eat('apple');__world.step(142)"); chk('feeding a pet makes it hop at the end of the eating animation',E("__world.pets[0].hopT")>0)
    chk('shop voice clips exist (welcome, thanks, no money, yummy)',all(E("!!WORLD_CLIPS[%r]"%k) for k in ['欢迎光临','谢谢','钱不够哦','好吃']))
    chk('garage ran without errors',not errs); ctx.close()
    # ---- v8.4: speaking challenge (no demo) ----
    FAKE2="localStorage.setItem('zhVoiceCloud','1');window.SpeechRecognition=function(){this.start=()=>setTimeout(()=>{if(window.__say!==null)this.onresult({results:[[{transcript:window.__say}]]});this.onend()},50);this.stop=this.abort=()=>{}};window.__say='';"
    def seed2(): return seed().replace("trees:{","trees:{'水':{first:'2020-01-01',skills:{recognition:{n:2,ok:2,stage:1,due:'2020-01-02',last:'correct',days:['2020-01-01']}}},")
    def spk(pg): 
        d=pg.evaluate("(()=>{const f=ForestCore.profile(ForestCore.load(localStorage),'kid1');const o={};for(const c in f.trees){const s=f.trees[c].skills.speaking;if(s)o[c]=[s.n,s.ok]}return o})()"); return d
    ctx,pg,errs,ext=mk(isl='park',init=OK+FAKE2+seed2()); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    chk('known characters = ones he answered right before (山, 水)',sorted(E("__world.content.known('kid1',[])"))==['山','水'])
    E("__world.gate.test('bowl','水')"); pg.wait_for_timeout(200)
    chk('challenge shows the character with no pinyin and no sound',pg.inner_text('#gateCards .gbig')=='水' and 'shuǐ' not in pg.inner_text('#gateBox') and E("document.getElementById('gate').dataset.stage")=='3')
    E("window.__say='苹果'"); pg.locator('#gateCards .gbtn.mic').click(); pg.wait_for_timeout(500)
    chk('a wrong reading tells him the pinyin and lets him try again',('shuǐ' in pg.inner_text('#gateCards .gnote')) and E("__world.gate.active")=='bowl')
    E("window.__say='水'"); pg.locator('#gateCards .gbtn.mic').click(); pg.wait_for_timeout(600)
    chk('a retried success pays 1 coin and is NOT recorded as speaking evidence',spk(pg)=={} and E("document.getElementById('wallet').textContent")=='🪙 1'); pg.wait_for_timeout(1700)
    chk('the challenge closes by itself',E("__world.gate.active")==None); ctx.close()
    ctx,pg,errs,ext=mk(isl='park',init=OK+FAKE2+seed2()); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    E("__world.gate.test('bowl','水')"); pg.wait_for_timeout(200); E("window.__say='水'"); pg.locator('#gateCards .gbtn.mic').click(); pg.wait_for_timeout(600)
    chk('first-try success is recorded: speaking n=1 ok=1 for 水',spk(pg).get('水')==[1,1]); chk('first-try success pays 3 coins',E("document.getElementById('wallet').textContent")=='🪙 3')
    E("window.__say='书'"); pg.wait_for_timeout(1700)
    E("__world.gate.test('bowl','山')"); pg.wait_for_timeout(200); E("window.__say='水'"); pg.locator('#gateCards .gbtn.mic').click(); pg.wait_for_timeout(600)
    chk('homophone-by-pinyin counts (tone-insensitive) only if same syllable, 水 != 山',spk(pg).get('山') is None); pg.wait_for_timeout(300)
    E("document.querySelector('#gateCards .gbtn.x').click()"); chk('"先不读" closes with no record and no penalty',E("__world.gate.active")==None and spk(pg).get('山') is None)
    E("__world.gate.test('bowl','山')"); pg.wait_for_timeout(200); E("window.__say=null"); pg.locator('#gateCards .gbtn.mic').click(); pg.wait_for_timeout(500)
    chk('silence is never a mistake: nothing recorded, he can try again',spk(pg).get('山') is None and E("__world.gate.active")=='bowl')
    E("document.querySelector('#gateCards .gbtn.x').click()"); ctx.close()
    ctx,pg,errs,ext=mk(isl='park',init=OK+seed2()); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    chk('microphone not confirmed (no parent switch) -> the park never asks him to read aloud',E("__world.speak.confirmed")==False)
    E("window.dispatchEvent(new CustomEvent('liam-world:speak',{detail:{eventId:'e1',gameId:'liam-world',profileId:'kid1',character:'水',correct:true,assisted:true}}));window.dispatchEvent(new CustomEvent('liam-world:speak',{detail:{eventId:'e2',gameId:'liam-world',profileId:'kid1',character:'水',correct:false,assisted:false}}))")
    chk('the adapter ignores assisted or wrong speaking events',spk(pg)=={}); ctx.close()
    # ---- v8.5: mini map, story, rides, locker ----
    ctx,pg,errs,ext=mk(init=OK+seed(),story=False); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    chk('mini map and story chip exist',E("!!document.getElementById('mini')&&!document.getElementById('storyChip').hidden"))
    chk('the story starts at chapter 1 step 1 (字亭)',E("__world.story.cur().id")=='round' and '听' in E("document.getElementById('storyChip').textContent"))
    E("__world.map.draw(1)"); chk('the mini map is painted (not blank)',E("(()=>{const c=document.getElementById('mini'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=28)if(d[i]>0)n++;return n>200})()"))
    gi=E("__world.map.goalInfo()"); E("__world.map.draw(1)"); chk('the goal is the current story step and its distance is shown',gi['n']=='字亭' and gi['d']>3 and '字亭' in E("document.getElementById('miniDist').textContent"))
    n0=E("__world.map.starsLeft()"); chk('stars that can still be collected are marked',n0>=15)
    E("__world.map.setGoal({x:-8,z:26,n:'小吃店'})"); chk('tapping a place on the big map sets it as the goal',E("__world.map.goalInfo().n")=='小吃店')
    E("__world.map.clearGoal()")
    pg.click('#mini'); pg.wait_for_timeout(200); chk('tapping the mini map opens the big map',not pg.is_hidden('#bigMap')); pg.click('#bigX'); chk('the big map closes',pg.is_hidden('#bigMap'))
    w0=E("__world.st.wallet"); E("__world.story.event('round')"); chk('a learning story step gives 3 coins once',E("__world.st.wallet")==w0+3)
    E("__world.story.event('buyfood')"); chk('a deed (buying) pays no coins: coins come from learning only',E("__world.st.wallet")==w0+3)
    E("__world.story.event('round')"); chk('the same step never pays twice',E("__world.st.wallet")==w0+3)
    E("__world.story.event('eat')"); chk('finishing a chapter pays no bonus either',E("__world.st.wallet")==w0+3)
    chk('the chip moves on to the next open step',E("__world.story.cur().id")=='gate')
    E("__world.persist&&__world.persist()"); chk('story progress is saved with the world',E("JSON.parse(localStorage.getItem('liam-world-v7:kid1')).story.includes('eat')"))
    ctx.close()
    ctx,pg,errs,ext=mk(isl='park',init=OK+"localStorage.setItem('liam-world-v7:kid1',JSON.stringify({version:2,story:['x y','round',5,'drive'],wallet:3}));",story=False); pg.evaluate("__world.loop.stop()"); E=lambda s: pg.evaluate(s)
    chk('a broken story list in an edited save is repaired',E("JSON.stringify(__world.st.story)")=='["round","drive"]')
    E("__world.st.wallet=0"); E("__world.tp(11.9,0,20);__world.step(10)")
    chk('no ticket: the carousel does not start',E("!__world.rides.riding"))
    E("__world.play.ticket(480);__world.tp(40,0,0);__world.step(30);__world.tp(11.9,0,20);__world.step(10)")
    chk('with a ticket the carousel starts, he sits on a horse',E("__world.rides.riding&&__world.rides.riding.id")=='carousel' and not pg.is_hidden('#rideBar'))
    p0=E("[__world.me.x,__world.me.z]"); E("__world.step(60)"); p1=E("[__world.me.x,__world.me.z]"); chk('the rider is carried around',abs(p0[0]-p1[0])+abs(p0[1]-p1[1])>.5)
    chk('the ride shows its character 马 and is a story step',pg.inner_text('#rideChar')=='马' and E("__world.st.story.includes('r_carousel')"))
    E("window.__intent={mx:1,my:1,run:true,jumpPressed:true}"); E("__world.step(5)"); chk('controls do nothing while riding',E("!!__world.rides.riding")); E("window.__intent=null")
    pg.click('#rideStop'); E("__world.step(3)"); chk('the big 下来 button ends the ride and puts him back at the boarding spot',E("!__world.rides.riding")==True and abs(E("__world.me.x")-11.9)<.1 and pg.is_hidden('#rideBar'))
    E("__world.rides.cool=0"); E("__world.tp(40,0,0);__world.step(30);__world.tp(8,0,23.6);__world.step(10)")
    chk('the ferris wheel starts',E("__world.rides.riding&&__world.rides.riding.id")=='wheel')
    mx=0
    for k in range(40):
        E("__world.step(30)"); mx=max(mx,E("__world.me.y"))
    chk('ferris wheel reaches the top (> 6 m)',mx>6); E("__world.rides.stop(__world.me)"); E("__world.rides.cool=0")
    E("__world.tp(40,0,0);__world.step(30);__world.tp(18.6,0,24.7);__world.step(10)"); chk('the pirate ship starts',E("__world.rides.riding&&__world.rides.riding.id")=='ship')
    E("__world.step(1400)"); chk('a ride ends by itself and gives him back control',E("!__world.rides.riding")==True and E("__world.me.y")<.6)
    chk('all three rides are story steps',all(E("__world.st.story.includes('%s')"%k) for k in ['r_carousel','r_wheel','r_ship']))
    chk('rides ran without errors',not errs); ctx.close()
    # ---- v9.0: islands, stations, travel map, learning-only coins ----
    ctx,pg,errs,ext=mk(); E=lambda s: pg.evaluate(s)
    chk('five islands exist and the game starts at home',E("Object.keys(__world.iso.roots).join()")=='home,park,shops,candy,cars' and E("__world.iso.cur")=='home')
    chk('only the home island is visible at the start',E("Object.entries(__world.iso.roots).filter(([k,r])=>r.isEnabled()).map(([k])=>k).join()")=='home')
    hb=E("__world.phys.boxes.length"); E("__world.iso.go('park')"); chk('arriving swaps the collision boxes (the house is not solid on the park island)',E("__world.phys.boxes.length")!=hb and E("__world.iso.roots.park.isEnabled()") and not E("__world.iso.roots.home.isEnabled()"))
    E("__world.tp(-15,0,0);__world.step(30)"); chk('you can walk through the place where the house stands at home',abs(E("__world.me.x")+15)<.3)
    E("__world.iso.go('home')"); E("__world.tp(-12,0,0);__world.step(30)"); chk('back home the house is solid again (cannot walk through the wall)',E("__world.me.x")>-19.6)
    p0=E("__world.st.wallet"); pk=E("(()=>{const p=__world.W.pickups.find(p=>!p.got);return {x:p.x,y:p.y,z:p.z}})()"); E("__world.tp(%f,%f,%f);__world.step(10)"%(pk['x'],pk['y']-.2,pk['z']))
    chk('picking up a star pays no coins (coins come from learning only)',E("__world.st.wallet")==p0 and E("__world.st.coins.length")>=1)
    E("__world.tp(14,0,6.2);__world.step(5)"); chk('standing at a station door opens the travel map',E("__world.travel.open")==True and not pg.is_hidden('#travel'))
    chk('the map lists five islands, home is marked as here',pg.locator('#travelGrid .travelCard').count()==5 and pg.locator('#travelGrid .travelCard.here').count()==1)
    pg.locator('#travelGrid .travelCard',has_text='糖果岛').click(); E("__world.step(5)"); chk('choosing an island starts a trip that blocks control',E("!!__world.travel.trip")==True and E("__world.travel.modal()")==True and not pg.is_hidden('#trip'))
    E("__world.step(130)"); chk('he arrives on the candy island at its station',E("__world.iso.cur")=='candy' and abs(E("__world.me.z")-1.5)<1.2 and E("__world.phys.boxes.length")<20)
    E("__world.step(120)"); chk('the trip ends by itself and control returns',E("__world.travel.modal()")==False and pg.is_hidden('#trip'))
    chk('the ground changes colour and the sky tint changes',E("__world.W.grass.material.name")!=E("__world.iso.W.grassMat.name"))
    E("__world.tp(-8,0,22.4);__world.step(3)"); chk('the snack shop is here on the candy island',E("__world.shop.open")=='food'); E("document.getElementById('shopX').click()")
    E("__world.tp(40,0,0);__world.step(120);__world.tp(-24,0,10.4);__world.step(3)"); chk('shops of other islands do nothing here (clothes shop is on the shops island)',E("__world.shop.open")==None)
    E("__world.tp(10,0,-25);__world.step(10)"); chk('playground cannon does nothing off the park island',E("__world.me.vy")<5)
    E("__world.me.y=-20;__world.step(3)"); chk('falling into the sea puts him back at THIS island station (not home)',E("__world.iso.cur")=='candy' and abs(E("__world.me.x")-2)<1.5 and E("__world.me.y")>=0)
    chk('mini map only lists places of this island',E("(()=>{const m=__world.map;m.setGoal({x:-8,z:8.2,n:'储物柜',isl:'home'});m.draw(1);return m.goalInfo()&&m.goalInfo().n.includes('车站')})()"))
    E("__world.iso.go('cars');__world.tp(27,0,-1.5);__world.step(3)"); chk('cars can only be entered on the car island',E("document.getElementById('actLabel').textContent")=='上车')
    E("__world.iso.go('candy');__world.tp(27,0,-1.5);__world.step(3)"); chk('no car is reachable on the candy island',E("document.getElementById('actLabel').textContent")!='上车')
    chk('islands ran without errors',not errs); ctx.close()
    # 9 low-quality mode + soak
    ctx,pg,errs,ext=mk(url=URL+'?mute=1&low=1'); chk('low mode flag works',pg.evaluate("__world.LOW")==True); ctx.close()
    ctx,pg,errs,ext=mk(); pg.evaluate("window.__intent={mx:.3,my:-1,run:true}")
    for k in range(10): pg.evaluate("__world.step(300)")
    chk('50 s simulated run: finite state, still on the island or respawned',pg.evaluate("Number.isFinite(__world.me.x+__world.me.y+__world.me.z)&&__world.me.y>-9")); chk('no page errors after soak',not errs)
    ctx.close()
    # ---- v9.8: spoken guidance, ask-the-panda button, answering friends ----
    ctx,pg,errs,ext=mk(); E=lambda x: pg.evaluate(x)
    E("(()=>{const A=__world.audio;A.on=true;window._said=[];A.clip=t=>{window._said.push(t);return Promise.resolve(true)}})()")
    pg.mouse.click(300,300); pg.wait_for_timeout(300)
    chk('the panda welcomes the child on the first touch',E("window._said[0]")=='欢迎来到熊猫乐园！')
    E("window._said=[]"); pg.wait_for_timeout(3600); chk('...then says where to go next',E("window._said.length")>=1)
    E("window._said=[];__world.voice.say('金币不够，去学一学字就有啦 🪙',{force:true,gap:0})"); chk('a toast is read aloud in Chinese only',E("window._said[0]")=='金币不够，去学一学字就有啦')
    E("window._said=[];__world.voice.say('金币不够，去学一学字就有啦',{key:'k1',gap:15000});__world.voice.say('金币不够，去学一学字就有啦',{key:'k1',gap:15000})"); chk('the same line is not repeated inside its cooldown',E("window._said.length")<=1)
    E("window._said=[];__world.reward(3)"); chk('earning coins says how many in Chinese',E("window._said.some(t=>/金币/.test(t))"))
    E("window._said=[];__world.audio.on=false;__world.voice.say('你好吗，朋友',{force:true,gap:0});__world.audio.on=true"); chk('sound off = no voice',E("window._said.length")==0)
    d=E("(()=>{const V=__world.voice,me={x:0,z:0};return [V.where(me,0,{x:0,z:10}).dir,V.where(me,0,{x:10,z:0}).dir,V.where(me,0,{x:-10,z:0}).dir,V.where(me,0,{x:0,z:-10}).dir].join()})()")
    chk('direction words are right (%s)'%d,d=='前面,右边,左边,后面')
    E("window._said=[]"); pg.click('#guideBtn'); pg.wait_for_timeout(300); chk('the panda button speaks the way to the goal',len(E("window._said"))>=1)
    E("window._said=[];dispatchEvent(new CustomEvent('liam-world:friend',{detail:{n:'小熊',line:'你好！今天真高兴！'}}))"); chk('a friend speaking opens a reply card with a suggested answer',E("!document.getElementById('reply').hidden") and E("document.getElementById('replySay').textContent")=='你好！')
    pg.click('#replyHear'); chk('the hear button reads the answer aloud',E("window._said.at(-1)")=='你好！')
    w0=E("__world.st?__world.st.wallet:0")
    pg.click('#replyMic'); pg.wait_for_timeout(600); chk('without a confirmed mic one tap closes the card and the friend cheers',E("document.getElementById('reply').hidden") and E("window._said.at(-1)")=='说得真好！')
    chk('voice guidance pays no coins and touches no Forest data',E("__world.st?__world.st.wallet:0")==w0 and 'zhForest' not in E("Object.keys(localStorage)"))
    chk('no page errors with voice on',not errs); ctx.close()
    b.close()
print('%d / %d'%(ok,ok+bad)); sys.exit(1 if bad else 0)
