/* Builds the whole world: plaza island, home, build pad, roads, the 3-stage Obby in the sea, coins, pets, signs. Returns everything the systems need. */
import { Mesh, DynamicTexture, StandardMaterial, Color3 } from '../bjs.js';
/* small procedural textures (no image files): grass blades and sea ripples, tiled across the ground */
function procTex(scene, size, base, marks, seed) {
  const t = new DynamicTexture('pt', { width: size, height: size }, scene, true), g = t.getContext(); let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (const [color, n, len, wd] of marks) { g.strokeStyle = color; g.lineWidth = wd; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * size, y = r() * size, a = (r() - .5) * 1.2 - 1.57; for (const [ox, oy] of [[0, 0], [-size, 0], [size, 0], [0, -size], [0, size]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len); g.stroke(); } } }
  t.update(); return t;
}
function texMat(scene, tex, u, v, glow = .12) { const m = new StandardMaterial('tm', scene); tex.uScale = u; tex.vScale = v; m.diffuseTexture = tex; m.specularColor = Color3.Black(); m.emissiveColor = new Color3(glow, glow, glow); return m; }
export const WORDS = { 跑: ['pǎo', 'run'], 跳: ['tiào', 'jump'], 家: ['jiā', 'home'], 车: ['chē', 'car'], 建: ['jiàn', 'build'], 店: ['diàn', 'shop'], 行: ['háng', 'shop (row)'], 衣: ['yī', 'clothes'], 玩: ['wán', 'play'], 吃: ['chī', 'eat'], 票: ['piào', 'ticket'], 球: ['qiú', 'ball'], 塔: ['tǎ', 'tower'], 炮: ['pào', 'cannon'], 月: ['yuè', 'moon'], 蕉: ['jiāo', 'banana'], 滑: ['huá', 'slide'], 马: ['mǎ', 'horse'], 轮: ['lún', 'wheel'], 船: ['chuán', 'ship'], 听: ['tīng', 'listen'], 门: ['mén', 'door'], 说: ['shuō', 'speak'], 好: ['hǎo', 'good'], 穿: ['chuān', 'wear'], 色: ['sè', 'colour'] };
export const R_ISLAND = 36;
export const TILE_CYCLE = 4.5, TILE_SOLID = 3.8, TILE_WARN = 3.0, TILE_STAGGER = .5;   /* blinking tiles: solid 3.8 s of every 4.5 s (gone only 0.7 s, wobbling for 0.8 s first), each tile 0.5 s behind the previous */
export function buildWorld(kit, phys) {
  const W = { pads: [], checkpoints: [], pickups: [], signs: [], carSpawns: [], petSpots: [], bars: [], tiles: [], finish: null, buildPad: { x0: -6, x1: 6, z0: -21, z1: -9 }, wardrobe: { x: -18.2, z: 3.6 }, spawn: { x: 0, y: 0, z: 7 }, killY: -9, animated: [] };
  const { box, ball, cyl, disc, mat } = kit, scene = kit.scene;
  /* ---- sea, island ---- */
  const seaTex = procTex(scene, 256, '#3b86d0', [['#5aa6e8', 140, 18, 3], ['#2f6fb8', 90, 14, 3], ['#ffffff55', 40, 8, 2]], 11), sea = disc(500, '#3f8fd6', null, 0, -3, 0, { noShadow: true }); sea.material = texMat(scene, seaTex, 90, 90, .22); kit.shade(sea);
  W.tick = t => { seaTex.uOffset = t * .004; seaTex.vOffset = Math.sin(t * .13) * .02; };
  const base1 = kit.shade(cyl(R_ISLAND * 2 - 4, R_ISLAND * 2 - 10, 4, '#9b7a5a', null, 0, -2, 0, 48)), base2 = kit.shade(cyl(R_ISLAND * 2, R_ISLAND * 2, .3, '#7ac36a', null, 0, -.15, 0, 48, { glow: .35 }));
  const grassTex = procTex(scene, 512, '#74bd62', [['#8ad06f', 900, 9, 2], ['#5fa653', 700, 8, 2], ['#a6dc7a', 160, 7, 2], ['#ffe9a8', 30, 3, 3]], 5), gd = disc(R_ISLAND, '#7ac36a', null, 0, .008, 0, { noShadow: true }); gd.material = texMat(scene, grassTex, 26, 26, .1); kit.shade(gd); W.grass = gd; W.grassMat = gd.material; W.keep = [sea, base1, base2, gd];
  phys.addIsland(0, 0, R_ISLAND, 0);
  kit.shade(disc(9, '#eadcb6', null, 0, .03, 0)); kit.shade(disc(6.2, '#f6ecd0', null, 0, .045, 0));
  kit.shade(disc(31, '#6b7280', null, 0, .02, 0)); kit.shade(disc(23.2, '#7ac36a', null, 0, .035, 0, { glow: .35 }));
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; kit.shade(box(.5, .01, 2, '#f8f8f0', null, Math.cos(a) * 27, .05, Math.sin(a) * 27)).rotation.y = -a; }
  /* ---- trees & flowers (instances) ---- */
  const trunk = box(.7, 2.2, .7, '#8a5a3a', null, 0, 0, 0), crown = ball(3.4, '#3f9d5a', null, 0, 0, 0, 1, 1.05, 1), crown2 = ball(2.4, '#5bb86a', null, 0, 0, 0);
  [trunk, crown, crown2].forEach(m => { m.isVisible = false; });
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const treeAt = (x, z, sc = 1) => { for (const [m, y] of [[trunk, 1.1], [crown, 3.4], [crown2, 4.9]]) { const i = m.createInstance('t'); i.position.set(x, y * sc, z); i.scaling.set(sc, sc, sc); i.freezeWorldMatrix(); } phys.addBox({ minx: x - .4, maxx: x + .4, miny: 0, maxy: 2.4 * sc, minz: z - .4, maxz: z + .4 }); };
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd() * .15, r = 32.6 + rnd() * 2; treeAt(Math.cos(a) * r, Math.sin(a) * r, .9 + rnd() * .5); }
  for (const [x, z] of [[-8, 16], [10, 17], [-13, -12], [15, -6], [5, 19], [-4, 13]]) treeAt(x, z, .9 + rnd() * .3);
  const fl = [['#ff8fb8', '#ffd166'], ['#ffd166', '#ff8fb8'], ['#b07cf0', '#ffffff']].map(([c, d]) => { const s = cyl(.05, .05, .5, '#4a9a52', null, 0, 0, 0, 5), f = ball(.32, c, null, 0, 0, 0, 1, .6, 1); s.isVisible = false; f.isVisible = false; return [s, f]; });
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.283, r = 10 + rnd() * 24; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (r > 22.5 && r < 31.5) continue; if (x > -21 && x < -9 && z > -6 && z < 6) continue; if (x > -7 && x < 7 && z > -22 && z < -8) continue; const [s, f] = fl[i % 3]; for (const [m, y] of [[s, .25], [f, .55]]) { const q = m.createInstance('f'); q.position.set(x, y, z); q.freezeWorldMatrix(); } }
  /* ---- home ---- */
  const hx0 = -20, hx1 = -10, hz0 = -5, hz1 = 5, wh = 4, t = .4;
  kit.shade(box(10.4, .3, 10.4, '#d8a86a', null, -15, .0, 0)); phys.addBox({ minx: hx0, maxx: hx1, miny: -.3, maxy: .15, minz: hz0, maxz: hz1, noHead: true });
  const wall = (x0, x1, z0, z1, hex = '#fdf1d8') => { kit.shade(box(x1 - x0, wh, z1 - z0, hex, null, (x0 + x1) / 2, wh / 2 + .15, (z0 + z1) / 2)); phys.addBox({ minx: x0, maxx: x1, miny: 0, maxy: wh + .15, minz: z0, maxz: z1 }); };
  wall(hx0, hx0 + t, hz0, hz1); wall(hx0, hx1, hz1 - t, hz1); wall(hx0, hx1, hz0, hz0 + t); wall(hx1 - t, hx1, hz0, -1.6); wall(hx1 - t, hx1, 1.6, hz1);
  kit.shade(box(.3, 1.2, 3.2, '#9bd7f0', null, hx0 + .1, 2.2, 0, { alpha: .6 }));  /* window on back wall (decor) */
    const gable = kit.prism(4.6, 1.6, .6, '#e5484d', null, hx1 + .4, wh + .15, 0); gable.rotation.y = Math.PI / 2; kit.shade(gable);
  const chim = box(.9, 1.6, .9, '#b9714f', null, hx0 + 1.2, wh + .9, hz1 - 1.2); kit.shade(chim);
  /* furniture */
  const bed = kit.node('bed', null, -17.5, .15, -3); box(2.2, .5, 3.2, '#8a5a3a', bed, 0, .25, 0); box(2, .3, 3, '#7ac3e8', bed, 0, .6, 0); box(1.4, .3, .8, '#fff', bed, 0, .85, -1.1); phys.addBox({ minx: -18.6, maxx: -16.4, miny: 0, maxy: .75, minz: -4.6, maxz: -1.4 });
  const wd = kit.node('wardrobe', null, W.wardrobe.x, .15, W.wardrobe.z); box(2, 3.2, .9, '#b07a4a', wd, 0, 1.6, 0); box(.9, 3, .06, '#c58e5a', wd, -.48, 1.6, .5); box(.9, 3, .06, '#c58e5a', wd, .48, 1.6, .5); ball(.12, '#ffd166', wd, -.1, 1.6, .55); ball(.12, '#ffd166', wd, .1, 1.6, .55);
  phys.addBox({ minx: W.wardrobe.x - 1, maxx: W.wardrobe.x + 1, miny: 0, maxy: 3.3, minz: W.wardrobe.z - .5, maxz: W.wardrobe.z + .5 });
  const tbl = kit.node('table', null, -13, .15, -2.5); cyl(2, 2, .12, '#f3c98b', tbl, 0, .8, 0, 16); cyl(.2, .2, .8, '#8a5a3a', tbl, 0, .4, 0, 8); phys.addBox({ minx: -14, maxx: -12, miny: 0, maxy: .9, minz: -3.5, maxz: -1.5 });
  kit.label('家', '', 2.6, 1.3, '#fff0c9', '#e5484d', 190).position.set(hx1 + .6, wh + 2.0, 0); W.signs.push({ word: '家', x: -9, z: 0 });
  W.homeLabel = true;
  /* ---- build pad ---- */
  const bp = W.buildPad; kit.shade(box(bp.x1 - bp.x0 + 1, .12, bp.z1 - bp.z0 + 1, '#c9b38a', null, 0, .06, (bp.z0 + bp.z1) / 2)); kit.shade(box(bp.x1 - bp.x0, .14, bp.z1 - bp.z0, '#f0e2b6', null, 0, .07, (bp.z0 + bp.z1) / 2));
  for (let i = 0; i <= 12; i++) { kit.shade(box(.03, .02, 12, '#00000012', null, bp.x0 + i, .15, (bp.z0 + bp.z1) / 2)); kit.shade(box(12, .02, .03, '#00000012', null, 0, .15, bp.z0 + i)); }
  const bl = kit.label('建', '', 2.4, 1.3, '#fff0c9', '#3b82f6', 190); bl.position.set(0, 3.2, bp.z1 + 1.5); cyl(.15, .15, 3, '#8a5a3a', null, 0, 1.5, bp.z1 + 1.55, 6); W.signs.push({ word: '建', x: 0, z: bp.z1 + 2.5 });
  /* ---- cars spawn ---- */
  W.carSpawns.push({ x: 27, z: 0, yaw: 0, color: '#e5484d' }, { x: -27, z: 4, yaw: Math.PI, color: '#3b82f6' });
  const cl = kit.label('车', '', 2.2, 1.2, '#fff0c9', '#e5484d', 180); cl.position.set(24.2, 2.6, -4); cyl(.15, .15, 2.4, '#8a5a3a', null, 24.2, 1.2, -4.05, 6); W.signs.push({ word: '车', x: 24.2, z: -4 });
  /* ---- pets to find ---- */
  W.petSpots = [{ kind: 0, x: 12, z: 12 }, { kind: 1, x: -9, z: 15 }, { kind: 2, x: 14, z: -11 }];
  /* ---- plaza coins ---- */
  let cid = 0; const coin = (x, y, z) => W.pickups.push({ id: 'c' + (cid++), x, y, z, got: false });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; coin(Math.cos(a) * 14, 1.1, Math.sin(a) * 14); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3; coin(Math.cos(a) * 5, 1.1, Math.sin(a) * 5 + 0); }
  /* ---- OBBY in the sea ---- */
  const top = (id, cx, y, cz, w, d, hex, o = {}) => { const b = phys.addBox({ minx: cx - w / 2, maxx: cx + w / 2, miny: y - .8, maxy: y, minz: cz - d / 2, maxz: cz + d / 2, ...o }); const m = box(w, .8, d, hex, null, cx, y - .4, cz); W.pads.push({ b, m, cx, y, cz }); return { b, m }; };
  const col = ['#ffd166', '#7ac3e8', '#ff8fb8', '#b07cf0', '#7ac36a'];
  kit.shade(box(5, .5, 3, '#c9a37a', null, 38.2, -.25, 0)); phys.addBox({ minx: 35.7, maxx: 40.7, miny: -.5, maxy: 0, minz: -1.5, maxz: 1.5 });  /* bridge from the island */
  const cp = (id, cx, y, cz, w = 6) => { W.checkpoints.push({ id, x: cx, y, z: cz, w }); const f = kit.node('flag', null, cx + w / 2 - .6, y, cz - w / 2 + .6); cyl(.1, .1, 2.6, '#8a5a3a', f, 0, 1.3, 0, 6); box(1.1, .7, .05, '#ff5d73', f, .55, 2.2, 0); };
  top('s1', 43.5, 0, 0, 6, 6, '#7ac36a'); cp('s1', 43.5, 0, 0);
  const steps = [[49.5, .8, 1.2], [53.8, 1.6, -1.2], [58.1, 2.4, 1.2], [62.4, 3.2, 0]]; steps.forEach(([x, y, z], i) => top('a' + i, x, y, z, 3.2, 3.2, col[i % 5]));
  const mv = phys.addBox({ minx: 67.3, maxx: 70.7, miny: 2.4, maxy: 3.2, minz: -1.7, maxz: 1.7 }); const mvm = box(3.4, .8, 3.4, '#ff8f4d', null, 69, 2.8, 0); phys.addMover(mv, t => ({ x: 69 + Math.sin(t * .6) * 3.2, y: 2.4, z: 0 })); W.animated.push({ m: mvm, b: mv, kind: 'mover' });
  top('s2', 79, 3.2, 0, 6, 6, '#7ac36a'); cp('s2', 79, 3.2, 0);
  top('b0', 88.2, 3.2, 0, 8, 8, '#7ac3e8'); const bar = phys.addBar({ x: 88.2, y: 3.2, z: 0, len: 6.2, thick: .7, height: 1.3, speed: 1.15 }); const barm = box(6.2, 1.1, .7, '#ff5d73', null, 88.2, 3.85, 0); box(.9, 1.5, .9, '#ffd166', barm, 0, 0, 0); W.bars.push({ bar, m: barm });
  top('t0', 95.6, 3.9, 0, 3.2, 3.2, '#ff8fb8'); const tr = top('tramp', 100.5, 4.0, 0, 3.4, 3.4, '#ffd166', { bounce: 19 }); box(2.6, .3, 2.6, '#ff5d73', null, 100.5, 4.1, 0); ball(1.2, '#ffffff', null, 100.5, 4.35, 0, 1.4, .25, 1.4);
  kit.label('跳', '', 2, 1.1, '#fff0c9', '#e5484d', 170).position.set(100.5, 7.3, -2.2); W.signs.push({ word: '跳', x: 100.5, z: 0 });
  top('s3', 106.3, 8.4, 0, 6, 6, '#7ac36a'); cp('s3', 106.3, 8.4, 0);
  for (let i = 0; i < 5; i++) { const cx = 113.1 + i * 4.5, o = phys.addBox({ minx: cx - 1.6, maxx: cx + 1.6, miny: 7.6, maxy: 8.4, minz: -1.6, maxz: 1.6 }), m = box(3.2, .8, 3.2, col[(i + 2) % 5], null, cx, 8.0, 0); W.tiles.push({ b: o, m, cx, phase: i * TILE_STAGGER }); }
  top('fin', 139.3, 8.4, 0, 8, 8, '#ffd166'); W.finish = { x: 139.3, y: 8.4, z: 0 };
  const fl2 = kit.node('goal', null, 139.3, 8.4, 0); cyl(.15, .15, 4, '#8a5a3a', fl2, -2.5, 2, -2.5, 6); box(2, 1.2, .08, '#ff5d73', fl2, -1.5, 3.4, -2.5); ball(1.3, '#ffd166', fl2, 0, 1.0, 0, 1, 1.3, 1); cyl(.3, .9, 1, '#c9a050', fl2, 0, .4, 0, 8);
  const rl = kit.label('跑', '', 2.2, 1.2, '#fff0c9', '#3b82f6', 180); rl.position.set(41, 3.0, 3.6); cyl(.15, .15, 2.6, '#8a5a3a', null, 41, 1.3, 3.55, 6); W.signs.push({ word: '跑', x: 41.5, z: 0 });
  /* obby coins */
  for (const [x, y, z] of [[49.5, 1.9, 1.2], [53.8, 2.7, -1.2], [58.1, 3.5, 1.2], [62.4, 4.3, 0], [66, 4.3, 0], [72, 4.3, 0], [79, 4.4, 0], [84.8, 4.4, 0], [88.2, 5.7, 3], [91.6, 4.4, 0], [95.6, 5.1, 0], [100.5, 8.4, 0], [102.5, 11, 0], [106.3, 9.6, 0], [113.1, 9.6, 0], [117.6, 9.6, 0], [122.1, 9.6, 0], [126.6, 9.6, 0], [131.1, 9.6, 0], [139.3, 9.6, 3]]) coin(x, y, z);
  /* coin / pickups visuals */
  const cm = cyl(.9, .9, .14, '#ffd24a', null, 0, 0, 0, 20, { glow: .45 }); cm.rotation.x = Math.PI / 2; cm.bakeCurrentTransformIntoVertices(); cm.isVisible = false;
  for (const p of W.pickups) { p.m = cm.createInstance('coin'); p.m.position.set(p.x, p.y, p.z); }
  W.coinSrc = cm;
  return W;
}
