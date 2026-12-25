/* What makes each island look like itself (v9.0). Non-blocking decoration only, merged by material to keep draw calls low. */
import { ISLANDS } from '../systems/islands.js';
import { ARCADE } from './arcade.js';
import { HUNTS } from '../systems/hunt.js';
import { ITEMS, FRIENDS } from '../systems/tasks.js';
export function buildIslandDecor(kit, id) {
  const { box, ball, cyl, torus, disc, node } = kit, NS = { noShadow: true }, root = node('decor-' + id, null, 0, 0, 0);
  const rnd = (() => { let s = 11 + id.length * 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const st = ISLANDS[id].station, pick = a => a[Math.floor(rnd() * a.length)];
  /* keep game houses, their doors, the game circle, friends and things to find free of decoration */
  const busy = [...Object.values(ARCADE).filter(a => a.island === id).flatMap(a => [[a.x, a.z, 4.6], [a.door[0], a.door[1], 2.6]]), [HUNTS[id].x, HUNTS[id].z, HUNTS[id].big ? 5 : HUNTS[id].R + 3], ...FRIENDS[id].map(f => [f.x, f.z, 2.4]), ...ITEMS[id].at.map(([x, z]) => [x, z, 1.6])];
  const spot = (rMin, rMax, avoid = []) => { for (let k = 0; k < 40; k++) { const a = rnd() * 6.283, r = rMin + rnd() * (rMax - rMin), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - st[0], z - st[1] + 3) < 7) continue; if (avoid.concat(busy).some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue; return [x, z]; } return [0, 30]; };
  if (id === 'park') {
    const cols = ['#ff6b81', '#ffd166', '#4ecdc4', '#7b3fe4', '#ff9f43', '#54a0ff'], av = [[16, -8, 9], [22, -16, 6], [10, -25, 5], [18, -22, 6], [28, -12, 4], [17, -2, 5], [16, 20, 10], [8, 27, 7], [19, 27, 6], [14, 17, 5]];
    for (let i = 0; i < 18; i++) { const [x, z] = spot(9, 31, av), c = pick(cols), h = 3 + rnd() * 2; cyl(.03, .03, h, '#ffffff', root, x, h / 2, z, 4, NS); ball(1.1, c, root, x, h + .5, z, 1, 1.15, 1, { noShadow: true, glow: .25 }); }
    for (let i = 0; i < 12; i++) { const [x, z] = spot(8, 32, av), c = pick(cols); cyl(.1, .12, 3.4, '#8a5a3a', root, x, 1.7, z, 6, NS); const f = box(.05, .6, 1.0, c, root, x, 3.1, z + .5, NS); void f; }
    for (let i = 0; i < 70; i++) { const [x, z] = spot(3, 33); disc(.28 + rnd() * .2, pick(cols), root, x, .06, z, NS); }
    for (let i = 0; i < 3; i++) { const [x, z] = spot(14, 27, av); cyl(0, 4.2, 1.6, pick(cols), root, x, 3.2, z, 12, NS); cyl(3.8, 3.8, 1.5, '#fffaf0', root, x, 1.3, z, 12, NS); }
  }
  if (id === 'shops') {
    const av = [[-24, 14, 7], [-17, 22, 7], [-8, 26, 6]];
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, r = 24 + (i % 2) * 5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - st[0], z - st[1]) < 6 || av.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
      cyl(.1, .14, 3.8, '#3b3b46', root, x, 1.9, z, 6, NS); ball(.7, '#ffe9a8', root, x, 4, z, 1, 1, 1, { noShadow: true, glow: .9 }); }
    for (let i = 0; i < 8; i++) { const [x, z] = spot(10, 30, av); box(2.2, .25, .7, '#8a5a3a', root, x, .55, z, NS); box(2.2, .5, .12, '#8a5a3a', root, x, .85, z - .3, NS); box(.12, .5, .6, '#4a4a55', root, x - .9, .25, z, NS); box(.12, .5, .6, '#4a4a55', root, x + .9, .25, z, NS); }
    for (let i = 0; i < 12; i++) { const [x, z] = spot(8, 31, av); box(1.4, .5, .6, '#c9835a', root, x, .25, z, NS); for (let k = 0; k < 4; k++) ball(.35, pick(['#ff8fb8', '#ffd166', '#b07cf0', '#ffffff']), root, x - .5 + k * .33, .65, z, 1, .8, 1, NS); }
    for (let i = 0; i < 40; i++) { const [x, z] = spot(4, 33, av); box(1.2, .02, 1.2, i % 2 ? '#cdb998' : '#e4d3b8', root, x, .05, z, NS); }
    for (let i = 0; i < 10; i++) { const [x, z] = spot(9, 31, av), c = pick(['#e5484d', '#3b82f6', '#22c55e', '#f59e0b']); cyl(.07, .07, 2.6, '#888', root, x, 1.3, z, 6, NS); cyl(0, 1.8, .8, c, root, x, 2.9, z, 10, NS); }
  }
  if (id === 'candy') {
    const cols = ['#ff6b9d', '#ffd166', '#7bdff2', '#b388ff', '#ff9f68', '#8ce99a'], av = [[-8, 26, 8]];
    for (let i = 0; i < 34; i++) { const [x, z] = spot(8, 33, av), c = pick(cols), h = 2.2 + rnd() * 1.4; cyl(.12, .14, h, '#ffffff', root, x, h / 2, z, 6, NS); ball(2.2 + rnd() * .8, c, root, x, h + 1.0, z, 1, 1, .35, { noShadow: true, glow: .22 }).rotation.y = rnd() * 3; }
    for (let i = 0; i < 14; i++) { const [x, z] = spot(7, 32, av); for (let k = 0; k < 5; k++) cyl(.18, .18, .6, k % 2 ? '#ffffff' : '#e5484d', root, x, .3 + k * .6, z, 8, NS); torus(.9, .2, '#e5484d', root, x + .38, 3.1, z, NS).rotation.x = Math.PI / 2; }
    for (let i = 0; i < 34; i++) { const [x, z] = spot(5, 33, av); ball(1.1 + rnd(), pick(cols), root, x, .3, z, 1, .6, 1, { noShadow: true, glow: .2 }); }
    for (let i = 0; i < 3; i++) { const [x, z] = spot(12, 28, av); const t = torus(3.4, 1.2, pick(['#f4a261', '#ffb3c7']), root, x, .9, z, NS); void t; torus(2.9, .45, '#ffffff', root, x, 1.45, z, NS); }
    for (let i = 0; i < 4; i++) { const [x, z] = spot(12, 28, av); cyl(1.7, 1.3, 1.1, '#f4a261', root, x, .55, z, 12, NS); ball(2.3, pick(['#ffb3c7', '#bde3ff', '#fff2a8']), root, x, 1.7, z, 1, .8, 1, NS); ball(.5, '#e5484d', root, x, 2.8, z, 1, 1, 1, NS); }
    for (let i = 0; i < 3; i++) { const [x, z] = spot(12, 28, av); cyl(0, 1.6, 2.6, '#f2c078', root, x, 1.3, z, 10, NS).rotation.x = Math.PI; ball(1.8, pick(['#ffb3c7', '#fff2a8']), root, x, 3.0, z, 1, 1, 1, NS); }
  }
  if (id === 'cars') {
    const ring = disc(18, '#4b5563', root, 6, .05, -14, NS); void ring; disc(12, '#8b93a1', root, 6, .06, -14, NS);
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; box(.35, .01, 1.8, '#f8f8f0', root, 6 + Math.cos(a) * 15, .08, -14 + Math.sin(a) * 15, NS).rotation.y = -a; }
    box(1, .6, 8, '#ffffff', root, 6, .1, -1, NS); for (let k = 0; k < 8; k++) box(1, .62, 1, k % 2 ? '#111' : '#fff', root, 6, .12, -4.5 + k, NS);
    for (const sx of [-1, 1]) cyl(.2, .2, 6, '#e5484d', root, 6 + sx * 5.2, 3, -1, 8, NS); box(10.6, 1.3, .3, '#ffffff', root, 6, 6, -1, NS);
    for (let i = 0; i < 20; i++) { const [x, z] = spot(6, 33); cyl(.1, .38, .7, '#ff7a1a', root, x, .35, z, 8, NS); cyl(.14, .26, .18, '#ffffff', root, x, .45, z, 8, NS); }
    for (let i = 0; i < 6; i++) { const [x, z] = spot(10, 32); for (let k = 0; k < 3; k++) torus(1.3, .5, '#1f2430', root, x, .25 + k * .5, z, NS); }
    for (let i = 0; i < 8; i++) { const [x, z] = spot(8, 32); cyl(.1, .1, 4.4, '#444b57', root, x, 2.2, z, 6, NS); box(.6, 1.4, .4, '#222', root, x, 4.4, z, NS); for (const [c, y] of [['#e5484d', 4.8], ['#ffd166', 4.4], ['#22c55e', 4.0]]) ball(.3, c, root, x, y, z - .22, 1, 1, 1, { noShadow: true, glow: .8 }); }
  }
  kit.merge([root]); return root;
}
