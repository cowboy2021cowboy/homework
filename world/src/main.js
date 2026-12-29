import { Engine, Scene, Vector3, Color3, Color4, FreeCamera, HemisphericLight, DirectionalLight, Mesh, MeshBuilder, StandardMaterial, DynamicTexture, Texture, ShadowGenerator, ImageProcessingConfiguration } from './bjs.js';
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
import { createLearn } from './systems/learn.js';
import { buildLearn } from './zones/learn.js';
import { buildDecor } from './zones/decor.js';
import { createPlay } from './systems/play.js';
import { createGate } from './systems/gate.js';
import { createSpeak } from './systems/speak.js';
import * as content from './systems/content.js';
import { buildShops } from './zones/shops.js';
import { createShop } from './systems/shop.js';
import { buildLocker, LOCKER } from './zones/locker.js';
import { createRides } from './systems/rides.js';
import { createStory } from './systems/story.js';
import { createMap } from './systems/minimap.js';
import { createIslands, ISLANDS, arrival } from './systems/islands.js';
import { createTravel, buildStation } from './systems/travel.js';
import { buildIslandDecor } from './zones/islandDecor.js';
import { buildArcade } from './zones/arcade.js';
import { createArcade } from './systems/arcade.js';
import { createHunt } from './systems/hunt.js';
import { createTasks } from './systems/tasks.js';
import { createVoice, replyFor } from './systems/voice.js';

const $ = id => document.getElementById(id), canvas = $('world');
const profile = activeProfile(localStorage), Q = new URLSearchParams(location.search);
/* ---- crash recovery: two failed starts in a row => lower quality (same game) ---- */
const BOOT = 'liam-world-boot'; let fails = 0;
try { const b = JSON.parse(localStorage.getItem(BOOT) || '{}'); fails = b.fails || 0; if (b.open) fails++; localStorage.setItem(BOOT, JSON.stringify({ open: 1, fails })); } catch { }
const LOW = Q.get('low') === '1' || (Q.get('low') !== '0' && fails >= 2);
setTimeout(() => { try { localStorage.setItem(BOOT, JSON.stringify({ open: 0, fails: 0 })); } catch { } }, window.WORLD_BOOT_MS || 6000);

let st = load(localStorage, profile);
const audio = createAudio(); audio.on = !(Q.get('mute') === '1');
const engine = new Engine(canvas, !LOW, { stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }, true);
let scale = LOW ? 2 : Math.max(1, (window.devicePixelRatio || 1) / 2); const BASE_SCALE = scale; engine.setHardwareScalingLevel(scale);   /* native pixels (3x phones render at 1.5x), anti-aliased */
const scene = new Scene(engine); scene.clearColor = new Color4(.62, .84, .96, 1); scene.fogMode = Scene.FOGMODE_LINEAR; scene.fogStart = 70; scene.fogEnd = 190; scene.fogColor = new Color3(.74, .9, .98);
scene.skipPointerMovePicking = true; scene.autoClearDepthAndStencil = true;
const hemi = new HemisphericLight('sky', new Vector3(.2, 1, .1), scene); hemi.intensity = .72; hemi.diffuse = new Color3(1, .98, .94); hemi.groundColor = new Color3(.42, .5, .36);
const SUN_DIR = new Vector3(-.5, -1, -.38).normalize(), sun = new DirectionalLight('sun', SUN_DIR.clone(), scene); sun.intensity = .78; sun.diffuse = new Color3(1, .95, .82);
/* image processing: filmic tone mapping + a little contrast + soft vignette */
const ip = scene.imageProcessingConfiguration; ip.toneMappingEnabled = !LOW; ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES; ip.exposure = 1.0; ip.contrast = 1.18; ip.vignetteEnabled = !LOW; ip.vignetteWeight = 1.6; ip.vignetteStretch = .4; ip.vignetteColor = new Color4(0, 0, 0, 0);
/* real-time shadows that follow the player (shadow map covers 2 x 34 m around the camera target) */
let shadows = null;
if (!LOW) {
  sun.autoUpdateExtends = false; sun.autoCalcShadowZBounds = false; sun.shadowMinZ = 1; sun.shadowMaxZ = 130; sun.orthoLeft = -34; sun.orthoRight = 34; sun.orthoTop = 34; sun.orthoBottom = -34;
  shadows = new ShadowGenerator(Q.get('sm') === '2048' ? 2048 : 1024, sun); shadows.usePercentageCloserFiltering = true; shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM; shadows.bias = .0007; shadows.normalBias = .03; shadows.setDarkness(.42);
}
const cam = new FreeCamera('cam', new Vector3(0, 6, -10), scene); cam.minZ = .3; cam.maxZ = 600; cam.fov = .95;
const kit = createKit(scene);
if (shadows) kit.hook = (m, kind) => { if (kind === 'solid') shadows.addShadowCaster(m); m.receiveShadows = true; };
const phys = createPhysics(), iso = createIslands({ scene, phys }); const W = iso.cap('home', () => buildWorld(kit, phys)); iso.W = W; let decorTick, lockerV;
iso.cap('home', () => { buildLearn(kit, W); decorTick = buildDecor(kit, W, phys, LOW); lockerV = buildLocker(kit, phys); });
buildShops(kit, W, phys, iso.cap); for (const id in ISLANDS) iso.cap(id, () => { buildStation(kit, id); if (id !== 'home') buildIslandDecor(kit, id); });
const arcadeV = buildArcade(kit, phys, iso.cap);
const fx = createFx(kit, LOW ? 24 : 60);
const camera = createCamera(cam);
camera.collide = (x, y, z) => { for (const s of phys.boxes) if (s.solid && s.maxy - s.miny > 1.2 && (s.maxx - s.minx > 1.6 || s.maxz - s.minz > 1.6) && x > s.minx - .3 && x < s.maxx + .3 && z > s.minz - .3 && z < s.maxz + .3 && y > s.miny - .3 && y < s.maxy + .3) return true; return false; };
if (shadows) { for (const m of scene.meshes) if (m.sourceMesh && m.name === 't') shadows.addShadowCaster(m); }   /* tree instances */
/* sky dome (vertical gradient) + sun */
{ const tex = new DynamicTexture('skyT', { width: 8, height: 256 }, scene, false), g = tex.getContext(), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#1b66d0'); gr.addColorStop(.4, '#4aa8f0'); gr.addColorStop(.5, '#bfe6fa'); gr.addColorStop(1, '#e4f4ec'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); tex.update();
  const dome = MeshBuilder.CreateSphere('sky', { diameter: 900, segments: 16, sideOrientation: Mesh.BACKSIDE }, scene), dm = new StandardMaterial('skyM', scene); iso.skyMat = dm; dm.emissiveTexture = tex; dm.disableLighting = true; dm.fogEnabled = false; dm.backFaceCulling = false; dome.material = dm; dome.infiniteDistance = true; dome.isPickable = false; dome.renderingGroupId = 0; dome.applyFog = false;
  const sunM = MeshBuilder.CreateSphere('sunball', { diameter: 70, segments: 12 }, scene), sm = new StandardMaterial('sunM', scene); sm.emissiveColor = new Color3(1, .97, .8); sm.disableLighting = true; sm.fogEnabled = false; sunM.material = sm; sunM.position = SUN_DIR.scale(-380); sunM.infiniteDistance = false; sunM.isPickable = false; }

/* ---- clouds ---- */
const clouds = []; for (let i = 0; i < 9; i++) { const n = kit.node('cl', null, (i * 53) % 300 - 150, 36 + (i % 3) * 7, (i * 97) % 260 - 130); for (const [x, y, z, d] of [[0, 0, 0, 9], [-5, -1, 1, 6], [5, -1, 0, 7]]) kit.ball(d, '#ffffff', n, x, y, z, 1.4, .55, 1, { glow: .6 }); clouds.push(n); }

/* ---- player ---- */
const me = newBody(W.spawn.x, 0, W.spawn.z); let yaw = 0, emote = null, dancing = false, avState = 'idle';
const av = createAvatar(kit, { outfit: st.outfit, hat: st.hat }); av.noBlob = !!shadows;
function cpPos(id) { if (id === 'spawn') return { x: W.spawn.x, y: 0, z: W.spawn.z }; const c = W.checkpoints.find(c => c.id === id); return c ? { x: c.x, y: c.y + .05, z: c.z } : { x: W.spawn.x, y: 0, z: W.spawn.z }; }
function respawn(toast = true) { const p = iso.cur === 'home' ? cpPos(st.cp) : (a => ({ x: a.x, y: 0, z: a.z }))(arrival(iso.cur)); Object.assign(me, { x: p.x, y: p.y + .3, z: p.z, vx: 0, vy: 0, vz: 0, knocked: false, launch: 0, slip: 0, gscale: 1 }); camera.snap(p.x, p.y, p.z); flash(); audio.boing(); if (toast) say('没关系，再来一次！'); }
respawn(false);

/* ---- pets ---- */
const pets = W.petSpots.map(s => { const p = createPet(kit, s.kind); p.home = { x: s.x, z: s.z }; p.x = s.x; p.z = s.z; p.yaw = 0; p.moving = false; const lab = kit.label(['猫', '狗', '兔'][s.kind], '', 1, 1, '#fff0c9', '#e5484d', 190); lab.billboardMode = Mesh.BILLBOARDMODE_ALL; lab.parent = p.root; lab.position.y = 1.5; lab.scaling.set(.55, .55, .55); p.lab = lab; return p; });
const petBy = k => pets.find(p => p.kind === k);
for (const p of pets) p.lab.setEnabled(!st.pets.includes(p.kind));

/* ---- friends (LocalNet) ---- */
const net = createLocalNet(), friendAv = new Map(), bubbles = new Map();
for (const f of net.friends()) { const a = createAvatar(kit, { outfit: f.outfit, hat: f.hat, fur: '#f1eadb' }); a.noBlob = !!shadows; friendAv.set(f.id, a); const bb = kit.label('', '', 2.6, 1.3, '#fff', '#234b40', 100); bb.billboardMode = 7; bb.setEnabled(false); bubbles.set(f.id, bb); }

/* ---- systems ---- */
const cars = iso.cap('cars', () => createCars(kit, phys, W.carSpawns)); if (shadows) { for (const c of cars.cars) c.shadow.setEnabled(false); for (const p of pets) p.shadow.setEnabled(false); }
const build = iso.cap('home', () => { const b = createBuild(kit, phys, W.buildPad, st); b.restore(st.blocks); return b; });
cars.onBump = () => { audio.bump(); camera.shake = .2; }; cars.onFall = () => say('小车回到路上了');
let driving = null, buildOn = false;
const input = createInput(document);
for (const p of W.pickups) if (st.coins.includes(p.id)) { p.got = true; p.m.setEnabled(false); }

/* ---- HUD ---- */
const toastEl = $('toast'); let toastT = 0; let voice = null;
function say(t, ms = 2200) { toastEl.textContent = t; toastEl.classList.add('on'); toastT = ms / 1000; if (voice) voice.toast(t); }
const play = iso.cap('park', () => createPlay({ kit, phys, W, audio, fx, say, low: LOW }));
const shop = createShop({ kit, st, play, cars, pets, audio, fx, say, hud: () => hud(), touch: () => touch(), persist: () => persist(), av, getMe: () => me, getYaw: () => yaw, locker: lockerV, cap: iso.cap, isl: iso, $ });
const rides = iso.cap('park', () => createRides({ kit, W, audio, fx, say, play, hooks: { onStart: id => story.event('r_' + id) }, $ }));
rides.onStop = () => rides.stop(me); iso.init();
const nearCar = () => iso.cur === 'cars' ? cars.nearest(me.x, me.z) : null;
iso.cap('home', () => st.toys.forEach((k, i) => play.addYardToy(k, i))); if (st.carColor) cars.paint(st.carColor);
const speak = createSpeak();
voice = createVoice({ audio, busy: () => !!(gate.active || learn.active || hunt.active || speak.mode === 'listening' || listening) });
let listening = false;
function reward(n) { if (!(n > 0)) return; st.wallet += n; st.earned += n; hud(); say('+' + n + ' 🪙', 1100); voice.coins(n); touch(); }
const gate = createGate({ audio, play, speak, $, hooks: { profile, reward, event: id => { story.event(id); tasks.event(id); }, touch: () => touch(), toast: say, burst: g => fx.burst(g.x, 2, g.z, 36, 7) } });
const story = createStory({ st, hooks: { touch: () => touch(), reward, say: c => audio.playChar(c), expose: w => exposure(w), persist: () => persist(), cheer: all => { audio.win(); fx.burst(me.x, 2.4, me.z, all ? 80 : 40, 8); } }, $ });
shop.ev = id => story.event(id); shop.onEat = () => story.event('eat'); story.sync({});
const map = createMap({ $, W, st, getMe: () => me, getYaw: () => camera.yaw, pets, story, isl: iso });
const travel = createTravel({ $, isl: iso, say, audio, fx, getMe: () => me, story, badge: id => tasks.stamp(id) ? '🏅 完成' : '📋 ' + tasks.count(id) + '/5', onArrive: (id, a) => { Object.assign(me, { x: a.x, y: 0, z: a.z, vx: 0, vy: 0, vz: 0, grounded: true, launch: 0, slip: 0, gscale: 1 }); yaw = 0; camera.yaw = 0; camera.snap(a.x, 0, a.z); persist(); } });
iso.onChange = id => { const home = id === 'home'; for (const p of pets) { const mine = st.pets.includes(p.kind); p.root.setEnabled(home || (mine && p.kind === st.pet)); p.shadow.setEnabled(false); p.lab.setEnabled(home && !mine); } friendAv.forEach(a => a.root && a.root.setEnabled(home)); bubbles.forEach(b => b.setEnabled && b.setEnabled(home)); if (buildOn) $('buildBtn').onclick(); $('buildBtn').hidden = !home; story.chip(); map.clearGoal(); hunt.cancel(); tasks.sync(); $('coins').hidden = $('stage').hidden = !home; learnHud(); };
const beacon = kit.cyl(1.4, 1.4, 30, '#ffd166', null, 0, 15, 0, 14, { glow: .9, alpha: .26, noShadow: true }); beacon.isPickable = false; beacon.setEnabled(false);
addEventListener('liam-world:complete', e => { if (e.detail && e.detail.profileId === profile) { story.event('round'); tasks.event('round', 'home'); } });
$('storyChip').onclick = () => { const c = story.cur(); if (c) audio.playChar(c.word); map.open(); };
function flash() { const f = $('fade'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function hud() { $('wallet').textContent = '🪙 ' + st.wallet; $('coins').textContent = '⭐ ' + st.coins.length + '/' + W.pickups.length; $('stage').textContent = '🚩 ' + st.best + '/3'; $('chars').textContent = '字 ' + st.chars.length; }
hud();
/* ---- learning: hear-and-find station, quests, wall of characters ---- */
function learnHud() { const q = learn.current(); if (hunt.active) { $('quest').hidden = true; hud(); return; } $('quest').hidden = !q || learn.active || iso.cur !== 'home'; if (q) { $('qIcon').textContent = q.icon; $('qZh').textContent = q.zh; $('qPy').textContent = q.py; } $('round').hidden = !learn.active; if (learn.active) $('rDots').textContent = [0, 1, 2, 3, 4].map(i => i < learn.round ? '●' : '○').join(' '); hud(); }
const hunt = createHunt(kit, iso.cap, { audio, fx, hooks: { profile, reward, me: () => driving ? driving.body : me, toast: (t, ms) => say(t, ms), found: (c, first) => { if (first && !st.chars.includes(c)) { st.chars.push(c); W.drawWall(st.chars); hud(); } touch(); }, done: id => { tasks.event('hunt', id); persist(); learnHud(); } } });
const tasks = createTasks({ $, kit, cap: iso.cap, isl: iso, st, audio, fx, say, map, hooks: { name: id => ISLANDS[id].zh, me: () => me, persist: () => persist() } });
const arcade = createArcade({ $, isl: iso, audio, say, onOpen: () => { persist(); hunt.cancel(); loop.stop(); }, onClose: () => { engine.resize(); loop.start(); }, onPlay: id => tasks.event('game') });
const learn = createLearn(kit, audio, st, fx, { profile, reward, toast: (t, ms) => say(t, ms), touch: () => touch(), persist: () => persist(), wall: () => W.drawWall(st.chars), hud: () => learnHud() });
W.drawWall(st.chars);
$('quest').onclick = () => { const q = learn.current(); if (q) learn.say(q.zh); }; $('rReplay').onclick = () => hunt.active ? hunt.replay() : learn.replay(); $('rQuit').onclick = () => { if (hunt.active) { hunt.cancel(); learnHud(); return; } learn.cancel(); learn.cool = true; };
let dirty = false; const persist = () => { st.blocks = build.serialize(); if (save(localStorage, profile, st)) dirty = false; }; const touch = () => { dirty = true; };
setInterval(() => { if (dirty) persist(); }, 15000); addEventListener('pagehide', persist); document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

/* ---- word signs: exposure only (never a right/wrong answer) ---- */
/* ---- spoken guidance (v9.8): welcome, new tasks, idle hints, 问问熊猫 button, answering friends ---- */
let vStoryId = null, vIdle = 0, vWelcomed = false, vAuto = 0, replyT = 0, replyLine = '';
const goalLine = () => voice.guideText(map.goalInfo(), me, camera.yaw);
function askGuide() { const t = goalLine(); say('🐼 ' + t, 3400); voice.say(t, { key: 'guide', gap: 0, force: true }); }
$('guideBtn').onclick = () => { audio.unlock(); askGuide(); };
addEventListener('pointerdown', () => { if (vWelcomed) return; vWelcomed = true; audio.unlock(); voice.say('欢迎来到熊猫乐园！', { force: true, gap: 0 }); setTimeout(() => voice.say(goalLine(), { key: 'guide', force: true, gap: 0 }), 3200); }, { once: true });
function voiceTick(dt) {
  const c = story.cur(); const id = c ? c.id : '#done';
  if (vStoryId === null) vStoryId = id; else if (id !== vStoryId) { vStoryId = id; if (c) setTimeout(() => voice.say('新任务！' + c.zh, { key: 'task-' + id, gap: 60000 }), 1800); }
  const moving = Math.abs(me.vx) + Math.abs(me.vz) > .3 || driving || !me.grounded;
  const modal = gate.active || shop.modal() || travel.modal() || rides.riding || arcade.modal() || tasks.modal() || learn.active || buildOn;
  if (moving || modal) vIdle = 0; else vIdle += dt;
  if (vWelcomed && vIdle > 25 && vAuto < 4 && performance.now() - voice.lastAuto > 60000) { voice.lastAuto = performance.now(); vAuto++; vIdle = 0; const t = vAuto % 2 ? goalLine() : '想去别的地方吗？点一点地图吧！'; say('🐼 ' + t, 3400); voice.say(t, { key: 'idle' + vAuto, force: true }); }
  if (replyT > 0 && (replyT -= dt) <= 0) $('reply').hidden = true;
}
addEventListener('liam-world:friend', e => {
  const d = e.detail || {}; if (!d.line || gate.active || learn.active) return; replyLine = replyFor(d.line); replyT = 9;
  $('replyWho').textContent = d.n + '：' + d.line; $('replySay').textContent = replyLine; $('replyHear').hidden = false; $('replyMic').hidden = false; $('reply').hidden = false; $('replyMic').textContent = speak.supported ? '🎤 我来说' : '👍 我说了';
});
$('replyHear').onclick = () => { replyT = 9; audio.clip(replyLine); };
$('replyX').onclick = () => { $('reply').hidden = true; replyT = 0; };
$('replyMic').onclick = async () => {
  replyT = 20; const target = [...replyLine.replace(/[^\u4e00-\u9fff]/g, '')].pop();
  if (!(speak.confirmed && speak.supported)) { $('reply').hidden = true; setTimeout(() => voice.say('说得真好！', { key: 'nice', force: true, gap: 0 }), 200); return; }
  listening = true; $('replyMic').textContent = '🎧 请说：' + replyLine; const r = await speak.listen(target); listening = false; $('replyMic').textContent = '🎤 再说一次';
  if (r.ok) { $('reply').hidden = true; replyT = 0; audio.win(); say('🌟 说得真好！', 1600); voice.say('说得真好！', { key: 'nice', force: true, gap: 0 }); }
  else if (r.err === 'silent') say('没听到，再说一次吧', 1600); else if (r.err === 'denied') { $('replyMic').textContent = '👍 我说了'; speak.stop(); } else say('再说一次吧', 1600);
};
const seen = new Map(); let qTick = 0; tasks.sync(); learnHud();
function exposure(word) { const now = performance.now(); if (now - (seen.get(word) || -1e9) < 90000) return; seen.set(word, now); st.words++; touch(); const d = exposureEvent(word, profile); window.dispatchEvent(new CustomEvent('liam-world:exposure', { detail: d })); say(word + '  ' + WORDS[word][0], 2600); audio.clip(word); }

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
function placeBlock() { if (iso.cap('home', () => build.place())) { audio.place(); touch(); } else if (build.target && !build.target.ok) say('这里不能放，走到沙地上'); }
$('wardrobeBtn').onclick = () => { wardrobeRefresh.forEach(f => f()); $('wardrobe').hidden = false; };
$('wClose').onclick = () => { $('wardrobe').hidden = true; };
const sw = $('wSwatches'), hs = $('wHats');
const wardrobeRefresh = [];
OUTFITS.forEach((c, i) => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', '颜色' + (i + 1)); b.onclick = () => { if (!st.ownOutfits.includes(i)) { say('去衣服店买一买吧 👕', 1800); audio.bump(); return; } st.outfit = i; av.setOutfit(i); audio.pop(); touch(); }; wardrobeRefresh.push(() => { const o = st.ownOutfits.includes(i); b.style.opacity = o ? 1 : .35; b.textContent = o ? '' : '🔒'; }); sw.append(b); });
const HAT_ICON = { none: '🚫', crown: '👑', cap: '🧢', flower: '🌸', party: '🎉' };
HATS.forEach(h => { const b = document.createElement('button'); b.onclick = () => { if (!st.ownHats.includes(h)) { say('去衣服店买一买吧 👕', 1800); audio.bump(); return; } st.hat = h; av.setHat(h); audio.pop(); touch(); }; wardrobeRefresh.push(() => { const o = st.ownHats.includes(h); b.style.opacity = o ? 1 : .35; b.textContent = HAT_ICON[h] + (o ? '' : '🔒'); }); hs.append(b); });
document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
/* ---- first / third person ---- */
const paws = [-1, 1].map(s => { const p = kit.ball(.12, '#2b2b33', null, 0, 0, 0, 1, 1.3, 1, { noShadow: true }); p.parent = cam; p.position.set(s * .2, -.24, .5); p.renderingGroupId = 1; p.isPickable = false; p.receiveShadows = false; const pad = kit.ball(.06, '#ff9aa8', null, 0, 0, 0, 1, .8, .5, { noShadow: true }); pad.parent = p; pad.position.set(0, .03, .06); pad.renderingGroupId = 1; return p; });
scene.setRenderingAutoClearDepthStencil(1, true, true, true);
function setView(v, quiet) { st.view = v; camera.fp = v === 'first'; if (camera.fp) { camera.fpPitch = -.08; } else { camera.pitch = .42; } cam.minZ = camera.fp ? .08 : .3; $('viewBtn').classList.toggle('on', camera.fp); $('viewBtn').textContent = camera.fp ? '👁' : '🎥'; $('cross').hidden = !camera.fp; for (const p of paws) p.setEnabled(camera.fp); if (!quiet) { say(camera.fp ? '第一人称：拖动屏幕看四周' : '第三人称视角', 2000); touch(); } }
$('viewBtn').onclick = () => setView(camera.fp ? 'third' : 'first');
setView(st.view, true);
document.querySelectorAll('#build [data-block]').forEach(b => { b.title = BLOCK_NAMES[b.dataset.block]; });

function enterCar(c) { learn.flags.drove = true; tasks.event('drive'); driving = c; c.driven = true; av.setVisible(true); audio.honk(); say('开车！摇杆控制方向', 2500); }
function exitCar() { const c = driving; if (!c) return; c.driven = false; driving = null; me.x = c.body.x + Math.cos(c.yaw) * 2.3; me.z = c.body.z - Math.sin(c.yaw) * 2.3; me.y = Math.max(c.body.y, phys.groundBelow(me.x, me.z, c.body.y + 1) || 0); me.vx = me.vz = me.vy = 0; c.speed = 0; }

/* ---- the step ---- */
let I = null, once = null, T = 0, frames = 0, slow = 0;
function readInput() { const r = input.read(); if (window.__intent) Object.assign(r, window.__intent); if (gate.active || shop.modal() || rides.riding || travel.modal() || arcade.modal() || tasks.modal()) Object.assign(r, { mx: 0, my: 0, run: false, jumpHeld: false, jumpPressed: false, act: false }); I = r; once = { jump: r.jumpPressed, act: r.act, pressed: r.pressed }; }
function step(dt) {
  T += dt; phys.update(dt);
  const J = once.jump, A = once.act, P = once.pressed; once.jump = false; once.act = false;
  /* tiles blink: solid 2.6 s, then 1.4 s of "gone", with a wobble warning */
  for (const t of W.tiles) { const ph = (T + t.phase) % TILE_CYCLE, solid = ph < TILE_SOLID; t.b.solid = solid; t.warn = ph > TILE_WARN && ph < TILE_SOLID; }
  /* keyboard build shortcuts */
  if (P.has('KeyB')) $('buildBtn').onclick(); if (buildOn) { if (P.has('KeyF') || (A && !driving)) placeBlock(); if (P.has('KeyX')) $('bDel').click(); if (P.has('KeyZ')) $('bUndo').click(); if (P.has('KeyR')) $('bRot').click(); }
  if (P.has('KeyV')) $('viewBtn').onclick(); if (P.has('KeyQ')) $('emoteWave').onclick(); if (P.has('KeyC')) $('emoteDance').onclick();
  /* act button */
  if (A && !buildOn) {
    if (driving) { exitCar(); } else { const c = nearCar(); if (c) enterCar(c); else if (iso.cur === 'home' && Math.hypot(me.x - LOCKER.door[0], me.z - LOCKER.door[1]) < 3) shop.openLocker(); else if (iso.cur === 'home' && Math.hypot(me.x - W.wardrobe.x, me.z - W.wardrobe.z) < 3.2) $('wardrobe').hidden = false; else { emote = { s: 'wave', t: 2 }; dancing = false; audio.pop(); } }
  }
  if (driving && J) { audio.honk(); }
  /* move */
  const fyaw = camera.yaw, fx_ = Math.sin(fyaw), fz_ = Math.cos(fyaw), rx = Math.cos(fyaw), rz = -Math.sin(fyaw);
  const wx = fx_ * -I.my + rx * I.mx, wz = fz_ * -I.my + rz * I.mx, mag = Math.min(1, Math.hypot(wx, wz));
  let ev = {};
  if (driving) { rides.update(dt, me, true, T); cars.step(dt, driving, I); me.x = driving.body.x; me.y = driving.body.y; me.z = driving.body.z; me.vx = me.vz = 0; }
  else {
    cars.step(dt, null, I);
    const riding = iso.cur === 'park' && rides.update(dt, me, buildOn || shop.modal() || !!gate.active || travel.modal(), T);
    if (riding) { yaw = rides.yaw; } else {
    if (iso.cur === 'park') gate.update(dt, me, buildOn || !!driving || shop.modal() || travel.modal());
    shop.update(dt, me, buildOn || !!driving || !!gate.active || travel.modal());
    travel.update(dt, me, buildOn || !!driving || shop.modal() || !!gate.active);
    { const o = play.update(dt, me, yaw, buildOn || travel.modal(), iso.cur); if (o.yaw !== undefined) yaw = o.yaw; }
    const spd = I.run ? RUN : WALK;   /* full stick = walk (precise for platforms); the run button is the boost */
    ev = stepCharacter(phys, me, dt, mag > 0.05 ? wx / mag * Math.min(1, mag) : 0, mag > 0.05 ? wz / mag * Math.min(1, mag) : 0, mag > .05 ? spd : 0, J, I.jumpHeld);
    if (mag > .1) { const ty = Math.atan2(wx, wz); let d = ty - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yaw += d * Math.min(1, dt * 14); dancing = false; emote = emote && emote.s === 'wave' ? null : emote; }
    if (ev.jumped) audio.jump(); if (ev.landed) audio.land(); if (ev.bounced) { learn.flags.bounced = true; audio.boing(); camera.shake = .15; fx.burst(me.x, me.y + .3, me.z, 10, 3); }
    if (me.bonked) { me.bonked = false; audio.bump(); camera.shake = .25; say('哎呀，弹开啦！', 1200); }
    if (camera.fp) yaw = camera.yaw;
    if (me.y < W.killY) respawn();
    }
  }
  /* checkpoints, finish, coins, pets, signs */
  if (iso.cur === 'home' && !driving && me.grounded) for (const c of W.checkpoints) if (Math.abs(me.x - c.x) < c.w / 2 && Math.abs(me.z - c.z) < c.w / 2 && Math.abs(me.y - c.y) < .6 && st.cp !== c.id) { st.cp = c.id; st.best = Math.max(st.best, +c.id[1]); audio.check(); fx.burst(c.x, c.y + 1, c.z, 24, 6); say('存档点 ' + '一二三'[+c.id[1] - 1] + '！太棒了', 2400); hud(); persist(); }
  if (iso.cur === 'home' && !driving && me.grounded && W.finish && Math.hypot(me.x - W.finish.x, me.z - W.finish.z) < 4 && Math.abs(me.y - W.finish.y) < .8 && !W.finish.done) { W.finish.done = true; st.best = 3; st.finished++; audio.win(); fx.burst(W.finish.x, W.finish.y + 2, W.finish.z, 60, 9); say('🏆 过关啦！你真棒！', 4000); hud(); persist(); setTimeout(() => { W.finish.done = false; }, 6000); }
  if (iso.cur === 'home') for (const p of W.pickups) if (!p.got && Math.abs(me.x - p.x) < 1.4 && Math.abs(me.z - p.z) < 1.4 && me.y < p.y + .9 && me.y + 1.7 > p.y - .4) { p.got = true; p.m.setEnabled(false); st.coins.push(p.id); audio.coin(); fx.burst(p.x, p.y, p.z, 8, 3); hud(); touch(); }
  if (iso.cur === 'home') for (const p of pets) if (!st.pets.includes(p.kind) && Math.hypot(me.x - p.x, me.z - p.z) < 1.8 && Math.abs(me.y) < 1) { st.pets.push(p.kind); st.pet = p.kind; p.lab.setEnabled(false); audio.pet(); fx.burst(p.x, 1, p.z, 22, 5); say('找到' + PET_KINDS[p.kind].name + '啦！', 2600); touch(); persist(); }
  for (const s of W.signs) if ((s.island || 'home') === iso.cur && Math.hypot(me.x - s.x, me.z - s.z) < 5 && Math.abs(me.y - (phys.groundBelow(s.x, s.z, 50) || 0)) < 3) exposure(s.word);
  /* pets follow */
  for (const p of pets) {
    let tx, tz, spd = 3;
    if (p.kind === st.pet && st.pets.includes(p.kind)) { const bx = me.x - Math.sin(yaw) * 1.8 + Math.cos(yaw) * (p.kind - 1) * .5, bz = me.z - Math.cos(yaw) * 1.8 - Math.sin(yaw) * (p.kind - 1) * .5; tx = bx; tz = bz; const d = Math.hypot(tx - p.x, tz - p.z); spd = Math.min(11, 2 + d * 2.2); if (d > 14) { p.x = tx; p.z = tz; } }
    else { tx = p.home.x; tz = p.home.z; spd = 2; }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); p.moving = d > .5; if (p.moving) { const k = Math.min(d, spd * dt); p.x += dx / d * k; p.z += dz / d * k; p.yaw = Math.atan2(dx, dz); }
  }
  net.update(dt, me);
  { const away = buildOn || shop.modal() || travel.modal() || !!gate.active || rides.riding || tasks.modal() || learn.active; hunt.update(dt, me, away, driving, iso.cur); tasks.update(dt, driving ? driving.body : me, away, T); arcade.update(dt, me, away || !!driving || !!hunt.active); if (shop.open) tasks.event('shop'); }
  learn.update(dt, me, !!driving || buildOn || iso.cur !== 'home' || !!hunt.active || arcade.modal());
  if (qTick % 20 === 0) { if (learn.flags.drove) story.event('drive'); if (st.outfit > 0 || st.hat !== 'none') story.event('wear'); if (st.best >= 1) story.event('run'); }
  voiceTick(dt);
  if (++qTick % 20 === 0) { const q = learn.check({ cat: st.pets.includes(0), drove: learn.flags.drove, bounced: learn.flags.bounced, blocks: build.count(), coins: st.coins.length, best: st.best }); if (q) { audio.win(); fx.burst(me.x, me.y + 1.5, me.z, 36, 7); say('✅ ' + q.zh + '！', 2800); learn.say(q.zh); learnHud(); persist(); } }
  fx.update(dt);
  build.update(buildOn, me.x, me.z, yaw);
}
function render(alpha, d) {
  frames++; const dt = d || 1 / 60;
  const hideAv = camera.fp; if (av.hidden !== hideAv) av.setVisible(!hideAv);
  /* avatar pose */
  const sp = Math.hypot(me.vx, me.vz); let s = 'idle';
  if (driving || rides.riding) s = 'sit'; else if (shop.eating) s = 'eat'; else if (!me.grounded) s = me.vy > 0 ? 'jump' : 'fall'; else if (sp > 7.2) s = 'run'; else if (sp > .6) s = 'walk'; else if (play.pose) s = play.pose; else if (emote) { s = emote.s; emote.t -= dt; if (emote.t <= 0) emote = null; } else if (dancing) s = 'dance';
  if (driving) { const c = driving; av.root.scaling.setAll(.75); av.update(dt, 'sit'); av.place(c.body.x - Math.sin(c.yaw) * .2, c.body.y + .5, c.body.z - Math.cos(c.yaw) * .2, c.yaw, c.body.y); }
  else { av.root.scaling.setAll(1); av.update(dt, s, sp); const gy = phys.groundBelow(me.x, me.z, me.y); av.place(me.x, me.y, me.z, yaw + play.spin, gy); }
  for (const p of pets) { p.update(dt, p.moving); const gy = phys.groundBelow(p.x, 50, 50) === -Infinity ? 0 : 0; void gy; p.place(p.x, Math.max(0, phys.groundBelow(p.x, p.z, 4)), p.z, p.yaw); }
  for (const f of net.friends()) { const a = friendAv.get(f.id); a.update(dt, f.state); a.place(f.x, 0, f.z, f.yaw, 0); const bub = bubbles.get(f.id);
    if (f.sayNew && f.say) { f.sayNew = false; const g = bub.tex.getContext(); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#3b82f6'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 242); g.fillStyle = '#234b40'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 120px system-ui, "PingFang SC", "Noto Sans CJK SC", sans-serif'; g.fillText(f.say[0], 256, 100); g.font = '58px system-ui'; g.fillStyle = '#3b82f6'; g.fillText(f.say[1], 256, 205); bub.tex.update(); if (Math.hypot(f.x - me.x, f.z - me.z) < 9) audio.clip(f.say[0]); }
    bub.setEnabled(iso.cur === 'home' && (!!f.say)); bub.position.set(f.x, 2.9, f.z); }
  for (const t of W.tiles) { t.m.setEnabled(t.b.solid || (T + t.phase) % TILE_CYCLE > TILE_CYCLE - .35); t.m.position.y = 8.0 + (t.warn ? Math.sin(T * 40) * .06 : 0); }
  for (const a of W.animated) if (a.kind === 'mover') a.m.position.set((a.b.minx + a.b.maxx) / 2, a.b.miny + .4, (a.b.minz + a.b.maxz) / 2);
  for (const b of W.bars) { b.m.rotation.y = -b.bar.angle; }
  for (const p of W.pickups) if (!p.got) { p.m.rotation.y = T * 2.6; p.m.position.y = p.y + Math.sin(T * 3 + p.x) * .12; }
  for (const c of clouds) { c.position.x += dt * .8; if (c.position.x > 170) c.position.x = -170; }
  /* camera */
  if (camera.fp) {
    if (driving) camera.updateFP(dt, { x: driving.body.x - Math.sin(driving.yaw) * .3, y: driving.body.y + 1.3, z: driving.body.z - Math.cos(driving.yaw) * .3 }, I.drag, driving.yaw); else camera.updateFP(dt, { x: me.x, y: me.y + 1.55, z: me.z }, I.drag, null);
    const w = Math.min(1, Math.hypot(me.vx, me.vz) / 6), sw = Math.sin(T * 9) * .04 * w, up = me.grounded ? 0 : .12;
    paws[0].position.set(-.2, -.24 + sw + up, .5 + sw); paws[1].position.set(.2, -.24 - sw + up, .5 - sw); for (const p of paws) p.setEnabled(!driving);
  } else if (driving) camera.update(dt, { x: driving.body.x, y: driving.body.y, z: driving.body.z }, I.drag, driving.yaw, 13); else camera.update(dt, { x: me.x, y: me.y, z: me.z }, I.drag, null, buildOn ? 11 : 9);
  if (shadows) sun.position.set(camera.tx - SUN_DIR.x * 70, camera.ty - SUN_DIR.y * 70, camera.tz - SUN_DIR.z * 70);
  /* HUD */
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.classList.remove('on'); }
  const lab = buildOn ? '放' : driving ? '下车' : iso.cur === 'home' && Math.hypot(me.x - LOCKER.door[0], me.z - LOCKER.door[1]) < 3 ? '储物柜' : nearCar() ? '上车' : Math.hypot(me.x - W.wardrobe.x, me.z - W.wardrobe.z) < 3.2 ? '衣柜' : '👋';
  if ($('actLabel').textContent !== lab) $('actLabel').textContent = lab;
  $('wardrobeBtn').hidden = !(iso.cur === 'home' && Math.hypot(me.x - W.wardrobe.x, me.z - W.wardrobe.z) < 4);
  /* adaptive resolution: if the device is slow, render fewer pixels (the game itself is unchanged) */
  slow += dt; if (slow > 3 && frames > 120) { const fps = engine.getFps(); if (fps && fps < 40 && scale < 2.2) { scale += .25; engine.setHardwareScalingLevel(scale); } slow = 0; }
  arcadeV.tick(T, iso.cur); tasks.render(dt, T);
  W.tick && W.tick(T); decorTick(T); map.update(dt, T); story.update(dt); { const gi = map.goalInfo(); beacon.setEnabled(!!gi && gi.d > 5); if (gi) beacon.position.set(gi.x, 15, gi.z); } play.render(T, dt); W.learnTick && W.learnTick(T); if (!camera.fp && !driving) av.root.setEnabled((camera.cd || 9) > 3);
  scene.render();
}
const loop = createLoop(step, render, 60, readInput);
readInput(); camera.snap(me.x, me.y, me.z); camera.update(1, { x: me.x, y: me.y, z: me.z }, { dx: 0, dy: 0 }, null, 9);
addEventListener('resize', () => engine.resize());
$('loading') && ($('loading').hidden = true);
say('左边摇杆跑，右边按钮跳！', 4000);
loop.start();
window.__world = { voice, arcade, hunt, tasks, iso, travel, rides, story, map, lockerV, shop, content, speak, reward, gate, play, net, learn, audio, shadows, paws, setView, BASE_SCALE, TILE_CYCLE, TILE_SOLID, phys, me, st, W, cars, build, camera, loop, scene, engine, av, pets, step: n => { for (let i = 0; i < n; i++) { readInput(); step(1 / 60); } render(0, 1 / 60); }, tp: (x, y, z) => { Object.assign(me, { x, y, z, vx: 0, vy: 0, vz: 0 }); camera.snap(x, y, z); }, getYaw: () => yaw, driving: () => driving, buildOn: () => buildOn, say, persist, LOW, profile };
