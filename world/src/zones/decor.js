/* Dressing the world: fountain, windmill, lamp posts, fences, blossom trees, bushes, flowers, rocks, balloons, shoreline foam, butterflies, birds. All non-blocking except the fountain rim.
   Repeated things are instances of one hidden source mesh (cheap on tablets). Returns tick(t) for the animated parts. */
import { R_ISLAND } from './world.js';
export function buildDecor(kit, W, phys, low = false) {
  const { box, ball, cyl, node, disc } = kit, A = [];
  const NS = { noShadow: true };
  const hidden = m => { m.isVisible = false; return m; };
  const inst = (src, x, y, z, sc = 1, ry = 0) => { const i = src.createInstance('d'); i.position.set(x, y, z); i.scaling.setAll(sc); i.rotation.y = ry; i.freezeWorldMatrix(); return i; };
  const rnd = (() => { let s = 91; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  /* ---- shoreline foam ---- */
  const foam1 = disc(R_ISLAND + 3.2, '#d6f1ff', null, 0, -2.97, 0, { alpha: .5, glow: .5, noShadow: true }), foam2 = disc(R_ISLAND + 1.5, '#ffffff', null, 0, -2.95, 0, { alpha: .55, glow: .6, noShadow: true });
  W.keep.push(foam1, foam2);
  /* ---- fountain in the middle of the plaza ---- */
  const fx0 = 0, fz0 = 0, F = node('fountain', null, fx0, 0, fz0);
  cyl(5, 5.3, .7, '#c9ccd6', F, 0, .35, 0, 28); cyl(4.3, 4.3, .72, '#79c8ee', F, 0, .37, 0, 28, { glow: .45, noShadow: true }); cyl(1, 1.3, 1.4, '#c9ccd6', F, 0, 1.0, 0, 16); cyl(2.4, 2.6, .3, '#d9dce6', F, 0, 1.55, 0, 20); cyl(.5, .6, 1, '#c9ccd6', F, 0, 2.1, 0, 12); ball(.7, '#79c8ee', F, 0, 2.7, 0, 1, 1, 1, { glow: .5, noShadow: true });
  phys.addBox({ minx: -2.5, maxx: 2.5, miny: -.1, maxy: .7, minz: -2.5, maxz: 2.5 });
  const drops = []; for (let i = 0; i < (low ? 8 : 18); i++) { const d = ball(.18, '#bfeaff', F, 0, 2.7, 0, 1, 1, 1, { glow: .6, noShadow: true }); drops.push({ d, a: i / 18 * 6.283, ph: i * .31 }); }
  /* ---- windmill on the south-west shore ---- */
  const MW = node('windmill', null, -24, 0, -24); cyl(1.6, 2.6, 7, '#f1e6cf', MW, 0, 3.5, 0, 12); cyl(0, 2.2, 2, '#c8503f', MW, 0, 8, 0, 12); box(.9, 1.4, .08, '#7a5a3a', MW, 0, .7, 1.3); box(.7, .7, .08, '#9bd7f0', MW, 0, 4.4, 1.15);
  const blades = node('blades', MW, 0, 7, 1.5); ball(.6, '#7a5a3a', blades, 0, 0, 0); for (let i = 0; i < 4; i++) { const b = node('bl', blades, 0, 0, 0); b.rotation.z = i * Math.PI / 2; box(.5, 3.4, .06, '#fff6e0', b, 0, 2.2, 0); box(.08, 3.4, .12, '#7a5a3a', b, -.25, 2.2, 0); }
  MW.rotation.y = .6;
  /* ---- lamp posts on the inner road edge ---- */
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + .31, x = Math.cos(a) * 22.4, z = Math.sin(a) * 22.4; if (Math.hypot(x, z - 17) < 6.5 || (x > 8 && z < 10 && z > -32) || (x > 5 && x < 23 && z > 13 && z < 32)) continue; const L = node('lamp', null, x, 0, z); cyl(.14, .2, 3.2, '#3d4350', L, 0, 1.6, 0, 8); cyl(.3, .12, .2, '#3d4350', L, 0, 3.3, 0, 8); ball(.55, '#fff2b0', L, 0, 3.6, 0, 1, 1.15, 1, { glow: .95, noShadow: true }); }
  /* ---- fences: build pad (3 sides) ---- */
  const post = hidden(box(.16, .95, .16, '#b98a56', null, 0, 0, 0, NS)), bp = W.buildPad;
  const fence = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.3), ang = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i <= n; i++) inst(post, x0 + (x1 - x0) * i / n, .48, z0 + (z1 - z0) * i / n); for (const h of [.4, .78]) { const r = box(.07, .07, len, '#cfa06a', null, (x0 + x1) / 2, h, (z0 + z1) / 2, NS); r.rotation.y = ang; kit.shade(r); } };
  fence(bp.x0 - .6, bp.z0 - .6, bp.x1 + .6, bp.z0 - .6); fence(bp.x0 - .6, bp.z0 - .6, bp.x0 - .6, bp.z1 + .3); fence(bp.x1 + .6, bp.z0 - .6, bp.x1 + .6, bp.z1 + .3);
  /* ---- vegetation sources ---- */
  const bush = hidden(ball(1.7, '#4fae5c', null, 0, 0, 0, 1, .8, 1, NS)), bush2 = hidden(ball(1.2, '#6cc46e', null, 0, 0, 0, 1, .8, 1, NS)), rock = hidden(ball(1.4, '#a2a8b3', null, 0, 0, 0, 1.2, .7, 1, NS));
  const ch1 = hidden(ball(3.6, '#ff9fc4', null, 0, 0, 0, 1, .9, 1, NS)), ch2 = hidden(ball(2.5, '#ffc2d9', null, 0, 0, 0, 1, .9, 1, NS)), chT = hidden(box(.5, 2.4, .5, '#7a5a4a', null, 0, 0, 0, NS));
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + .12, r = 31.9 + rnd() * .7; if (Math.cos(a) * r > 8 && Math.sin(a) * r < 10 && Math.sin(a) * r > -32) continue; inst(rnd() > .5 ? bush : bush2, Math.cos(a) * r, .55, Math.sin(a) * r, .8 + rnd() * .6); }
  for (let i = 0; i < 12; i++) { const a = rnd() * 6.283, r = 33 + rnd() * 1.6; inst(rock, Math.cos(a) * r, .3, Math.sin(a) * r, .6 + rnd() * .8, rnd() * 3); }
  for (const [x, z] of [[-17, 12], [-17, -12], [4, -29], [7, 8], [-9, -17]]) { const s = .85 + rnd() * .3; inst(chT, x, 1.2 * s, z, s); inst(ch1, x, 3.5 * s, z, s); inst(ch2, x + 1 * s, 4.7 * s, z - .5 * s, s); phys.addBox({ minx: x - .35, maxx: x + .35, miny: 0, maxy: 2.6, minz: z - .35, maxz: z + .35 }); }
  /* flowers: daisy-like clusters near the paths */
  const stem = hidden(cyl(.04, .04, .5, '#4a9a52', null, 0, 0, 0, 5, NS)), petals = [['#ffffff', '#ffd166'], ['#ff8fb8', '#fff0a0'], ['#b9a2ff', '#ffffff'], ['#ffb347', '#fff6c0']].map(([c, d]) => [hidden(ball(.26, c, null, 0, 0, 0, 1, .35, 1, NS)), hidden(ball(.12, d, null, 0, 0, 0, 1, .6, 1, NS))]);
  for (let i = 0; i < (low ? 40 : 110); i++) { const a = rnd() * 6.283, r = 4 + rnd() * 19; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < 3.3 || (x > 8 && z < 10 && z > -32) || (x > 5 && x < 23 && z > 13 && z < 32) || Math.hypot(x, z - 17) < 5.2 || (x > -21 && x < -9 && z > -6 && z < 6) || (x > -7.5 && x < 7.5 && z > -22.5 && z < -8)) continue; const [p, c] = petals[i % 4]; inst(stem, x, .25, z); inst(p, x, .52, z, 1 + rnd() * .5); inst(c, x, .57, z); }
  /* ---- house details: door lintel, window frames, flower boxes ---- */
  box(.6, 1, 3.6, '#e5484d', null, -10, 3.65, 0); phys.addBox({ minx: -10.3, maxx: -9.7, miny: 3.1, maxy: 4.15, minz: -1.8, maxz: 1.8, noHead: false });
  for (const z of [-3, 3]) { box(.12, 1.5, 1.6, '#9bd7f0', null, -9.75, 2.3, z, { alpha: .6 }); box(.2, 1.7, .12, '#ffffff', null, -9.7, 2.3, z - .85, NS); box(.2, 1.7, .12, '#ffffff', null, -9.7, 2.3, z + .85, NS); box(.4, .3, 1.8, '#8a5a3a', null, -9.6, 1.4, z, NS); for (let k = 0; k < 4; k++) ball(.35, ['#ff8fb8', '#ffd166', '#fff', '#ff6b6b'][k], null, -9.55, 1.7, z - .6 + k * .4, 1, 1, 1, NS); }
  /* ---- obby: glowing inlays on every pad ---- */
  for (const p of W.pads) { const w = p.b.maxx - p.b.minx, d = p.b.maxz - p.b.minz; if (w < 2) continue; const t = box(w * .8, .05, d * .8, '#ffffff', null, p.cx, p.y + .03, p.cz, { alpha: .28, glow: .8, noShadow: true }); kit.shade(t); }
  /* ---- balloons ---- */
  const BAL = []; for (const [x, z, c] of [[10, 4, '#ff5d73'], [-6, 13, '#ffd166'], [-9, -9, '#7ac3e8'], [18, 16, '#b07cf0'], [-19, 17, '#7ac36a']]) { const n = node('bal', null, x, 0, z); cyl(.02, .02, 2.2, '#ffffff', n, 0, 1.1, 0, 4, NS); cyl(.5, .5, .1, '#8a5a3a', n, 0, .05, 0, 8); const b = ball(1.1, c, n, 0, 2.9, 0, 1, 1.2, 1, { glow: .35, noShadow: true }); ball(.28, '#ffffff', b, -.2, .3, .35, 1, 1.4, .5, NS); BAL.push({ n, b, ph: x }); }
  /* ---- butterflies + birds ---- */
  const BF = []; const cols = ['#ff9fc4', '#ffd166', '#9fd0ff', '#c9a8f5']; for (let i = 0; i < (low ? 5 : 12); i++) { const n = node('bf', null, 0, 2, 0), c = cols[i % 4], w1 = box(.34, .02, .26, c, n, -.18, 0, 0, { glow: .5, noShadow: true }), w2 = box(.34, .02, .26, c, n, .18, 0, 0, { glow: .5, noShadow: true }); box(.04, .04, .22, '#3a2f35', n, 0, 0, 0, NS); const a = rnd() * 6.283, r = 6 + rnd() * 14; BF.push({ n, w1, w2, cx: Math.cos(a) * r, cz: Math.sin(a) * r, rad: 1.5 + rnd() * 3, sp: .35 + rnd() * .4, ph: rnd() * 6, h: 1 + rnd() * 1.6 }); }
  const BR = []; for (let i = 0; i < (low ? 3 : 6); i++) { const n = node('bird', null, 0, 22, 0); ball(.7, '#ffffff', n, 0, 0, 0, .6, .5, 1.5, NS); const l = box(1.4, .05, .5, '#f3f3f3', n, -.75, 0, 0, NS), r = box(1.4, .05, .5, '#f3f3f3', n, .75, 0, 0, NS); BR.push({ n, l, r, ph: i * 1.05, rad: 38 + (i % 3) * 8, y: 20 + (i % 3) * 4, sp: .12 + .02 * i }); }
  return function tick(t) {
    foam1.scaling.setAll(1 + Math.sin(t * .7) * .012); foam1.material.alpha = .42 + Math.sin(t * .7) * .1; foam2.scaling.setAll(1 + Math.sin(t * .7 + 1.4) * .01);
    for (const d of drops) { const u = ((t * .8 + d.ph) % 1), r = 1.6 * Math.sin(u * Math.PI) + .15, y = 2.8 + 1.7 * Math.sin(u * Math.PI) - 2.4 * u * u * .6; d.d.position.set(Math.cos(d.a) * r * u * 1.8, y - u * 1.2, Math.sin(d.a) * r * u * 1.8); }
    blades.rotation.z = t * .8;
    for (const b of BAL) { b.b.position.y = 2.9 + Math.sin(t * 1.2 + b.ph) * .12; b.n.rotation.z = Math.sin(t * .8 + b.ph) * .04; }
    for (const f of BF) { const a = t * f.sp + f.ph; f.n.position.set(f.cx + Math.cos(a) * f.rad, f.h + Math.sin(a * 2.3) * .35, f.cz + Math.sin(a) * f.rad); f.n.rotation.y = -a + Math.PI; const fl = Math.sin(t * 22 + f.ph) * .9; f.w1.rotation.z = fl; f.w2.rotation.z = -fl; f.w1.position.x = -.17 * Math.cos(fl); f.w2.position.x = .17 * Math.cos(fl); }
    for (const b of BR) { const a = t * b.sp + b.ph; b.n.position.set(Math.cos(a) * b.rad, b.y + Math.sin(a * 3) * .8, Math.sin(a) * b.rad); b.n.rotation.y = -a; const fl = Math.sin(t * 5 + b.ph) * .5; b.l.rotation.z = fl; b.r.rotation.z = -fl; }
  };
}
