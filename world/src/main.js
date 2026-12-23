import { Engine, Scene, Vector3, Color3, Color4, FreeCamera, HemisphericLight, DirectionalLight, Mesh } from './bjs.js';
import { createLoop } from './core/loop.js';
import { createPhysics, newBody, stepCharacter, WALK, RUN } from './core/physics.js';
import { createInput } from './core/input.js';
import { createAudio } from './core/audio.js';
import { createCamera } from './core/camera.js';
import { load, save, activeProfile, exposureEvent } from './core/save.js';
import { createKit } from './gfx/kit.js';
import { createAvatar, OUTFITS, HATS } from './gfx/avatar.js';
import { createPet, PET_KINDS } from './gfx/pets.js';
import { createFx } from './gfx/fx.js';
import { buildWorld, WORDS, TILE_CYCLE, TILE_SOLID, TILE_WARN } from './zones/world.js';
import { createCars } from './systems/vehicle.js';
import { createBuild, BLOCK_NAMES } from './systems/build.js';
import { createLocalNet } from './systems/net.js';

const $ = id => document.getElementById(id), canvas = $('world');
const profile = activeProfile(localStorage), Q = new URLSearchParams(location.search);
/* ---- crash recovery: two failed starts in a row => lower quality (same game) ---- */
const BOOT = 'liam-world-boot'; let fails = 0;
try { const b = JSON.parse(localStorage.getItem(BOOT) || '{}'); fails = b.fails || 0; if (b.open) fails++; localStorage.setItem(BOOT, JSON.stringify({ open: 1, fails })); } catch { }
const LOW = Q.get('low') === '1' || (Q.get('low') !== '0' && fails >= 2);
setTimeout(() => { try { localStorage.setItem(BOOT, JSON.stringify({ open: 0, fails: 0 })); } catch { } }, window.WORLD_BOOT_MS || 6000);

let st = load(localStorage, profile);
const audio = createAudio(); audio.on = !(Q.get('mute') === '1');
const engine = new Engine(canvas, false, { stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }, true);
let scale = LOW ? 2 : Math.max(1, (window.devicePixelRatio || 1) / 1.5); engine.setHardwareScalingLevel(scale);
const scene = new Scene(engine); scene.clearColor = new Color4(.62, .84, .96, 1); scene.fogMode = Scene.FOGMODE_LINEAR; scene.fogStart = 70; scene.fogEnd = 190; scene.fogColor = new Color3(.74, .9, .98);
scene.skipPointerMovePicking = true; scene.autoClearDepthAndStencil = true;
new HemisphericLight('sky', new Vector3(.2, 1, .1), scene).intensity = .8; const sun = new DirectionalLight('sun', new Vector3(-.5, -1, -.35), scene); sun.intensity = .45;
const cam = new FreeCamera('cam', new Vector3(0, 6, -10), scene); cam.minZ = .3; cam.maxZ = 600; cam.fov = .95;
const kit = createKit(scene), phys = createPhysics(), W = buildWorld(kit, phys), fx = createFx(kit, LOW ? 24 : 60);
const camera = createCamera(cam);

/* ---- clouds ---- */
const clouds = []; for (let i = 0; i < 9; i++) { const n = kit.node('cl', null, (i * 53) % 300 - 150, 36 + (i % 3) * 7, (i * 97) % 260 - 130); for (const [x, y, z, d] of [[0, 0, 0, 9], [-5, -1, 1, 6], [5, -1, 0, 7]]) kit.ball(d, '#ffffff', n, x, y, z, 1.4, .55, 1, { glow: .6 }); clouds.push(n); }

/* ---- player ---- */
const me = newBody(W.spawn.x, 0, W.spawn.z); let yaw = 0, emote = null, dancing = false, avState = 'idle';
const av = createAvatar(kit, { outfit: st.outfit, hat: st.hat });
function cpPos(id) { if (id === 'spawn') return { x: W.spawn.x, y: 0, z: W.spawn.z }; const c = W.checkpoints.find(c => c.id === id); return c ? { x: c.x, y: c.y + .05, z: c.z } : { x: W.spawn.x, y: 0, z: W.spawn.z }; }
function respawn(toast = true) { const p = cpPos(st.cp); Object.assign(me, { x: p.x, y: p.y + .3, z: p.z, vx: 0, vy: 0, vz: 0, knocked: false }); camera.snap(p.x, p.y, p.z); flash(); audio.boing(); if (toast) say('没关系，再来一次！'); }
respawn(false);

/* ---- pets ---- */
const pets = W.petSpots.map(s => { const p = createPet(kit, s.kind); p.home = { x: s.x, z: s.z }; p.x = s.x; p.z = s.z; p.yaw = 0; p.moving = false; const lab = kit.label(['猫', '狗', '兔'][s.kind], '', 1, 1, '#fff0c9', '#e5484d', 190); lab.billboardMode = Mesh.BILLBOARDMODE_ALL; lab.parent = p.root; lab.position.y = 1.5; lab.scaling.set(.55, .55, .55); p.lab = lab; return p; });
const petBy = k => pets.find(p => p.kind === k);
for (const p of pets) p.lab.setEnabled(!st.pets.includes(p.kind));

/* ---- friends (LocalNet) ---- */
const net = createLocalNet(), friendAv = new Map();
for (const f of net.friends()) { const a = createAvatar(kit, { outfit: f.outfit, hat: f.hat, fur: '#f1eadb' }); friendAv.set(f.id, a); }

/* ---- systems ---- */
const cars = createCars(kit, phys, W.carSpawns), build = createBuild(kit, phys, W.buildPad, st); build.restore(st.blocks);
cars.onBump = () => { audio.bump(); camera.shake = .2; }; cars.onFall = () => say('小车回到路上了');
let driving = null, buildOn = false;
const input = createInput(document);
for (const p of W.pickups) if (st.coins.includes(p.id)) { p.got = true; p.m.setEnabled(false); }

/* ---- HUD ---- */
const toastEl = $('toast'); let toastT = 0;
function say(t, ms = 2200) { toastEl.textContent = t; toastEl.classList.add('on'); toastT = ms / 1000; }
function flash() { const f = $('fade'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function hud() { $('coins').textContent = '⭐ ' + st.coins.length + '/' + W.pickups.length; $('stage').textContent = '🚩 ' + st.best + '/3'; }
hud();
let dirty = false; const persist = () => { st.blocks = build.serialize(); if (save(localStorage, profile, st)) dirty = false; }; const touch = () => { dirty = true; };
setInterval(() => { if (dirty) persist(); }, 15000); addEventListener('pagehide', persist); document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

/* ---- word signs: exposure only (never a right/wrong answer) ---- */
const seen = new Map();
function exposure(word) { const now = performance.now(); if (now - (seen.get(word) || -1e9) < 90000) return; seen.set(word, now); st.words++; touch(); const d = exposureEvent(word, profile); window.dispatchEvent(new CustomEvent('liam-world:exposure', { detail: d })); say(word + '  ' + WORDS[word][0], 2600); audio.say(word); }

/* ---- UI wiring ---- */
$('sound').onclick = () => { audio.on = !audio.on; $('sound').textContent = audio.on ? '🔊' : '🔇'; };
if (!audio.on) $('sound').textContent = '🔇';
$('home').onclick = () => { driving && exitCar(); Object.assign(me, { x: W.spawn.x, y: 0, z: W.spawn.z, vx: 0, vy: 0, vz: 0 }); camera.snap(W.spawn.x, 0, W.spawn.z); flash(); };
$('emoteWave').onclick = () => { emote = { s: 'wave', t: 2.2 }; dancing = false; audio.pop(); };
$('emoteDance').onclick = () => { dancing = !dancing; emote = null; audio.pop(); };
$('petBtn').onclick = () => { if (!st.pets.length) { say('先去找小宠物吧！'); return; } const i = (st.pets.indexOf(st.pet) + 1) % st.pets.length; st.pet = st.pets[i]; say(PET_KINDS[st.pet].name + ' 跟着你'); audio.pet(); touch(); };
$('buildBtn').onclick = () => { buildOn = !buildOn; $('build').hidden = !buildOn; $('buildBtn').classList.toggle('on', buildOn); if (buildOn) say('走到沙地上，点“放”'); };
$('build').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.block) { build.kind = b.dataset.block; document.querySelectorAll('#build [data-block]').forEach(x => x.classList.toggle('sel', x === b)); }
  else if (b.id === 'bRot') { build.rot = (build.rot + 1) % 4; }
  else if (b.id === 'bPlace') placeBlock(); else if (b.id === 'bUndo') { if (build.undo()) { audio.remove(); touch(); } } else if (b.id === 'bDel') { if (build.remove()) { audio.remove(); touch(); } }
});
function placeBlock() { if (build.place()) { audio.place(); touch(); } else if (build.target && !build.target.ok) say('这里不能放，走到沙地上'); }
$('wardrobeBtn').onclick = () => { $('wardrobe').hidden = false; };
$('wClose').onclick = () => { $('wardrobe').hidden = true; };
const sw = $('wSwatches'), hs = $('wHats');
OUTFITS.forEach((c, i) => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', '颜色' + (i + 1)); b.onclick = () => { st.outfit = i; av.setOutfit(i); audio.pop(); touch(); }; sw.append(b); });
const HAT_ICON = { none: '🚫', crown: '👑', cap: '🧢', flower: '🌸', party: '🎉' };
HATS.forEach(h => { const b = document.createElement('button'); b.textContent = HAT_ICON[h]; b.onclick = () => { st.hat = h; av.setHat(h); audio.pop(); touch(); }; hs.append(b); });
document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
document.querySelectorAll('#build [data-block]').forEach(b => { b.title = BLOCK_NAMES[b.dataset.block]; });

function enterCar(c) { driving = c; c.driven = true; av.setVisible(true); audio.honk(); say('开车！摇杆控制方向', 2500); }
function exitCar() { const c = driving; if (!c) return; c.driven = false; driving = null; me.x = c.body.x + Math.cos(c.yaw) * 2.3; me.z = c.body.z - Math.sin(c.yaw) * 2.3; me.y = Math.max(c.body.y, phys.groundBelow(me.x, me.z, c.body.y + 1) || 0); me.vx = me.vz = me.vy = 0; c.speed = 0; }

/* ---- the step ---- */
let I = null, once = null, T = 0, frames = 0, slow = 0;
function readInput() { const r = input.read(); if (window.__intent) Object.assign(r, window.__intent); I = r; once = { jump: r.jumpPressed, act: r.act, pressed: r.pressed }; }
function step(dt) {
  T += dt; phys.update(dt);
  const J = once.jump, A = once.act, P = once.pressed; once.jump = false; once.act = false;
  /* tiles blink: solid 2.6 s, then 1.4 s of "gone", with a wobble warning */
  for (const t of W.tiles) { const ph = (T + t.phase) % TILE_CYCLE, solid = ph < TILE_SOLID; t.b.solid = solid; t.warn = ph > TILE_WARN && ph < TILE_SOLID; }
  /* keyboard build shortcuts */
  if (P.has('KeyB')) $('buildBtn').onclick(); if (buildOn) { if (P.has('KeyF') || (A && !driving)) placeBlock(); if (P.has('KeyX')) $('bDel').click(); if (P.has('KeyZ')) $('bUndo').click(); if (P.has('KeyR')) $('bRot').click(); }
  if (P.has('KeyQ')) $('emoteWave').onclick(); if (P.has('KeyC')) $('emoteDance').onclick();
  /* act button */
  if (A && !buildOn) {
    if (driving) { exitCar(); } else { const c = cars.nearest(me.x, me.z); if (c) enterCar(c); else if (Math.hypot(me.x - W.wardrobe.x, me.z - W.wardrobe.z) < 3.2) $('wardrobe').hidden = false; else { emote = { s: 'wave', t: 2 }; dancing = false; audio.pop(); } }
  }
  if (driving && J) { audio.honk(); }
  /* move */
  const fyaw = camera.yaw, fx_ = Math.sin(fyaw), fz_ = Math.cos(fyaw), rx = Math.cos(fyaw), rz = -Math.sin(fyaw);
  const wx = fx_ * -I.my + rx * I.mx, wz = fz_ * -I.my + rz * I.mx, mag = Math.min(1, Math.hypot(wx, wz));
  let ev = {};
  if (driving) { cars.step(dt, driving, I); me.x = driving.body.x; me.y = driving.body.y; me.z = driving.body.z; me.vx = me.vz = 0; }
  else {
    cars.step(dt, null, I);
    const spd = I.run ? RUN : WALK;   /* full stick = walk (precise for platforms); the run button is the boost */
    ev = stepCharacter(phys, me, dt, mag > 0.05 ? wx / mag * Math.min(1, mag) : 0, mag > 0.05 ? wz / mag * Math.min(1, mag) : 0, mag > .05 ? spd : 0, J, I.jumpHeld);
    if (mag > .1) { const ty = Math.atan2(wx, wz); let d = ty - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yaw += d * Math.min(1, dt * 14); dancing = false; emote = emote && emote.s === 'wave' ? null : emote; }
    if (ev.jumped) audio.jump(); if (ev.landed) audio.land(); if (ev.bounced) { audio.boing(); camera.shake = .15; fx.burst(me.x, me.y + .3, me.z, 10, 3); }
    if (me.bonked) { me.bonked = false; audio.bump(); camera.shake = .25; say('哎呀，弹开啦！', 1200); }
    if (me.y < W.killY) respawn();
  }
  /* checkpoints, finish, coins, pets, signs */
  if (!driving && me.grounded) for (const c of W.checkpoints) if (Math.abs(me.x - c.x) < c.w / 2 && Math.abs(me.z - c.z) < c.w / 2 && Math.abs(me.y - c.y) < .6 && st.cp !== c.id) { st.cp = c.id; st.best = Math.max(st.best, +c.id[1]); audio.check(); fx.burst(c.x, c.y + 1, c.z, 24, 6); say('存档点 ' + '一二三'[+c.id[1] - 1] + '！太棒了', 2400); hud(); persist(); }
  if (!driving && me.grounded && W.finish && Math.hypot(me.x - W.finish.x, me.z - W.finish.z) < 4 && Math.abs(me.y - W.finish.y) < .8 && !W.finish.done) { W.finish.done = true; st.best = 3; st.finished++; audio.win(); fx.burst(W.finish.x, W.finish.y + 2, W.finish.z, 60, 9); say('🏆 过关啦！你真棒！', 4000); hud(); persist(); setTimeout(() => { W.finish.done = false; }, 6000); }
  for (const p of W.pickups) if (!p.got && Math.abs(me.x - p.x) < 1.4 && Math.abs(me.z - p.z) < 1.4 && me.y < p.y + .9 && me.y + 1.7 > p.y - .4) { p.got = true; p.m.setEnabled(false); st.coins.push(p.id); audio.coin(); fx.burst(p.x, p.y, p.z, 8, 3); hud(); touch(); }
  for (const p of pets) if (!st.pets.includes(p.kind) && Math.hypot(me.x - p.x, me.z - p.z) < 1.8 && Math.abs(me.y) < 1) { st.pets.push(p.kind); st.pet = p.kind; p.lab.setEnabled(false); audio.pet(); fx.burst(p.x, 1, p.z, 22, 5); say('找到' + PET_KINDS[p.kind].name + '啦！', 2600); touch(); persist(); }
  for (const s of W.signs) if (Math.hypot(me.x - s.x, me.z - s.z) < 5 && Math.abs(me.y - (phys.groundBelow(s.x, s.z, 50) || 0)) < 3) exposure(s.word);
  /* pets follow */
  for (const p of pets) {
    let tx, tz, spd = 3;
    if (p.kind === st.pet && st.pets.includes(p.kind)) { const bx = me.x - Math.sin(yaw) * 1.8 + Math.cos(yaw) * (p.kind - 1) * .5, bz = me.z - Math.cos(yaw) * 1.8 - Math.sin(yaw) * (p.kind - 1) * .5; tx = bx; tz = bz; const d = Math.hypot(tx - p.x, tz - p.z); spd = Math.min(11, 2 + d * 2.2); if (d > 14) { p.x = tx; p.z = tz; } }
    else { tx = p.home.x; tz = p.home.z; spd = 2; }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); p.moving = d > .5; if (p.moving) { const k = Math.min(d, spd * dt); p.x += dx / d * k; p.z += dz / d * k; p.yaw = Math.atan2(dx, dz); }
  }
  net.update(dt, me);
  fx.update(dt);
  build.update(buildOn, me.x, me.z, yaw);
}
function render(alpha, d) {
  frames++; const dt = d || 1 / 60;
  /* avatar pose */
  const sp = Math.hypot(me.vx, me.vz); let s = 'idle';
  if (driving) s = 'sit'; else if (!me.grounded) s = me.vy > 0 ? 'jump' : 'fall'; else if (sp > 7.2) s = 'run'; else if (sp > .6) s = 'walk'; else if (emote) { s = emote.s; emote.t -= dt; if (emote.t <= 0) emote = null; } else if (dancing) s = 'dance';
  if (driving) { const c = driving; av.root.scaling.setAll(.75); av.update(dt, 'sit'); av.place(c.body.x - Math.sin(c.yaw) * .2, c.body.y + .5, c.body.z - Math.cos(c.yaw) * .2, c.yaw, c.body.y); }
  else { av.root.scaling.setAll(1); av.update(dt, s, sp); const gy = phys.groundBelow(me.x, me.z, me.y); av.place(me.x, me.y, me.z, yaw, gy); }
  for (const p of pets) { p.update(dt, p.moving); const gy = phys.groundBelow(p.x, 50, 50) === -Infinity ? 0 : 0; void gy; p.place(p.x, Math.max(0, phys.groundBelow(p.x, p.z, 4)), p.z, p.yaw); }
  for (const f of net.friends()) { const a = friendAv.get(f.id); a.update(dt, f.state); a.place(f.x, 0, f.z, f.yaw, 0); }
  for (const t of W.tiles) { t.m.setEnabled(t.b.solid || (T + t.phase) % TILE_CYCLE > TILE_CYCLE - .35); t.m.position.y = 8.0 + (t.warn ? Math.sin(T * 40) * .06 : 0); }
  for (const a of W.animated) if (a.kind === 'mover') a.m.position.set((a.b.minx + a.b.maxx) / 2, a.b.miny + .4, (a.b.minz + a.b.maxz) / 2);
  for (const b of W.bars) { b.m.rotation.y = -b.bar.angle; }
  for (const p of W.pickups) if (!p.got) { p.m.rotation.y = T * 2.6; p.m.position.y = p.y + Math.sin(T * 3 + p.x) * .12; }
  for (const c of clouds) { c.position.x += dt * .8; if (c.position.x > 170) c.position.x = -170; }
  /* camera */
  if (driving) camera.update(dt, { x: driving.body.x, y: driving.body.y, z: driving.body.z }, I.drag, driving.yaw, 13); else camera.update(dt, { x: me.x, y: me.y, z: me.z }, I.drag, null, buildOn ? 11 : 9);
  /* HUD */
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.classList.remove('on'); }
  const lab = buildOn ? '放' : driving ? '下车' : cars.nearest(me.x, me.z) ? '上车' : Math.hypot(me.x - W.wardrobe.x, me.z - W.wardrobe.z) < 3.2 ? '衣柜' : '👋';
  if ($('actLabel').textContent !== lab) $('actLabel').textContent = lab;
  $('wardrobeBtn').hidden = !(Math.hypot(me.x - W.wardrobe.x, me.z - W.wardrobe.z) < 4);
  /* adaptive resolution: if the device is slow, render fewer pixels (the game itself is unchanged) */
  slow += dt; if (slow > 3) { const fps = engine.getFps(); if (fps && fps < 24 && scale < 2.4) { scale += .3; engine.setHardwareScalingLevel(scale); } slow = 0; }
  scene.render();
}
const loop = createLoop(step, render, 60, readInput);
readInput(); camera.snap(me.x, me.y, me.z); camera.update(1, { x: me.x, y: me.y, z: me.z }, { dx: 0, dy: 0 }, null, 9);
addEventListener('resize', () => engine.resize());
$('loading') && ($('loading').hidden = true);
say('左边摇杆跑，右边按钮跳！', 4000);
loop.start();
window.__world = { TILE_CYCLE, TILE_SOLID, phys, me, st, W, cars, build, camera, loop, scene, engine, av, pets, step: n => { for (let i = 0; i < n; i++) { readInput(); step(1 / 60); } render(0, 1 / 60); }, tp: (x, y, z) => { Object.assign(me, { x, y, z, vx: 0, vy: 0, vz: 0 }); camera.snap(x, y, z); }, getYaw: () => yaw, driving: () => driving, buildOn: () => buildOn, say, persist, LOW, profile };
