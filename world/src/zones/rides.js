/* The fair (v8.5): ticket booth, carousel, ferris wheel and pirate ship in the south-east. Rides need the 🎟️ ticket from the booth.
   Only pure geometry + visuals live here; boarding and the ride paths are in systems/rides.js. */
export const FAIR = { x0: 6, x1: 22, z0: 14, z1: 31 };
export const RIDES = {
  carousel: { zh: '旋转木马', py: 'xuán zhuǎn mù mǎ', word: '马', cpy: 'mǎ', pic: '🎠', x: 16.5, z: 20, r: 3.3, pad: [11.9, 20], secs: 22 },
  wheel: { zh: '摩天轮', py: 'mó tiān lún', word: '轮', cpy: 'lún', pic: '🎡', x: 8, z: 26.8, R: 4.2, hub: 5.4, pad: [8, 23.6], secs: 30 },
  ship: { zh: '海盗船', py: 'hǎi dào chuán', word: '船', cpy: 'chuán', pic: '🏴‍☠️', x: 18.6, z: 27.6, arm: 4, pivot: 5.2, pad: [18.6, 24.7], secs: 22 },
};
export function buildRides(kit, W) {
  const NS = { noShadow: true }, V = {};
  const sign = (r, id) => {   /* pole + name board + ticket/play icon above the boarding pad */
    const [px, pz] = r.pad;
    kit.shade(kit.cyl(2.2, 2.4, .1, '#ffd166', null, px, .05, pz, 24, NS));
    kit.shade(kit.torus(2.0, .12, '#7ac36a', null, px, .12, pz, { glow: .8, noShadow: true }));
    const n = kit.node('rs-' + id, null, px, 0, pz); kit.cyl(.14, .14, 2.6, '#8a5a3a', n, -1.5, 1.3, 0, 6, NS);
    const l = kit.label(r.zh, '', 2.6, .95, '#fff0c9', '#7b3fe4', 120); l.parent = n; l.position.set(-1.5, 3.2, 0); l.billboardMode = 2;
    const pyl = kit.label(r.py, '', 2.6, .5, '#fff0c9', '#3b82f6', 56); pyl.parent = n; pyl.position.set(-1.5, 2.45, 0); pyl.billboardMode = 2;
    const tk = kit.label('🎟️', '', 1.1, 1.1, '#ffffff', '#000', 190); tk.parent = n; tk.position.set(0, 3.0, 0); tk.billboardMode = 7;
    const go = kit.label('▶', '', 1.1, 1.1, '#d9f7d0', '#16a34a', 200); go.parent = n; go.position.set(0, 3.0, 0); go.billboardMode = 7; go.setEnabled(false);
    W.signs.push({ word: r.word, x: px, z: pz });
    return { tk, go };
  };
  /* parts are built unparented (their coordinates are local to the node they will be parented to) and merged into ONE mesh each: far fewer draw calls */
  const pm = (parts, parent) => { const m = kit.mergeLocal(parts); if (m) m.parent = parent; return m; };
  const B = (w, h, d, hex, x, y, z) => kit.box(w, h, d, hex, null, x, y, z, NS), C = (a, b2, h, hex, x, y, z, seg) => kit.cyl(a, b2, h, hex, null, x, y, z, seg || 12, NS);
  /* --- carousel --- */
  { const c = RIDES.carousel, root = kit.node('carousel', null, c.x, 0, c.z);
    pm([C(c.r * 2, c.r * 2 + .2, .3, '#f4d58a', 0, .15, 0, 32), C(c.r * 2 - .6, c.r * 2 - .6, .05, '#e5484d', 0, .32, 0, 32)], root);
    const spin = kit.node('spin', root, 0, 0, 0);
    pm([C(.5, .6, 4.4, '#ffffff', 0, 2.2, 0, 10), C(0, c.r * 2 + .8, 1.7, '#e5484d', 0, 5.1, 0, 24), C(c.r * 2 + .8, c.r * 2 + .8, .25, '#ffd166', 0, 4.2, 0, 24), kit.ball(.5, '#ffd166', null, 0, 6.1, 0, 1, 1, 1, NS)], spin);
    const horses = [], cols = ['#ffffff', '#ffb3c7', '#bde3ff', '#fff2a8', '#d9c2ff', '#c8f0c0'];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, h = kit.node('h', spin, Math.sin(a) * 2.3, 0, Math.cos(a) * 2.3); h.rotation.y = a + Math.PI / 2;
      pm([C(.07, .07, 3.9, '#ffd166', 0, 2.2, 0, 6)], h); const body = kit.node('hb', h, 0, 1.1, 0);
      pm([B(1.2, .6, .5, cols[i], 0, 0, 0), B(.3, .8, .35, cols[i], .55, .45, 0), B(.5, .3, .3, cols[i], .85, .8, 0), B(.14, .5, .4, cols[i], -.4, -.5, 0), B(.14, .5, .4, cols[i], .4, -.5, 0)], body);
      horses.push({ h, body, a }); }
    V.carousel = { root, spin, horses, ...sign(c, 'carousel') }; }
  /* --- ferris wheel --- */
  { const w = RIDES.wheel, root = kit.node('wheel', null, w.x, 0, w.z), parts = [];
    for (const dz of [-1.2, 1.2]) for (const sg of [-1, 1]) { const leg = B(.35, w.hub + .6, .35, '#7b3fe4', sg * 1.9, (w.hub + .6) / 2 - .3, dz); leg.rotation.z = -sg * .33; parts.push(leg); }
    parts.push(B(.5, .5, 3, '#4b2a9a', 0, w.hub, 0)); pm(parts, root);
    const rim = kit.node('rim', root, 0, w.hub, 0), gondolas = [], rp = [];
    for (const dz of [-1.0, 1.0]) { const t = kit.torus(w.R * 2, .22, '#ff8fb8', null, 0, 0, dz, NS); t.rotation.x = Math.PI / 2; rp.push(t); }
    for (let i = 0; i < 8; i++) { const sp = B(.12, w.R * 2, .12, '#ffe0a3', 0, 0, 0); sp.rotation.z = i / 8 * 6.283; rp.push(sp); }
    pm(rp, rim);
    const cols = ['#e5484d', '#3b82f6', '#22c55e', '#f59e0b'];
    for (let i = 0; i < 8; i++) { const g = kit.node('g', root, 0, 0, 0); pm([B(1.5, 1.1, 1.6, cols[i % 4], 0, -.35, 0), B(1.7, .12, 1.8, '#ffffff', 0, .35, 0)], g); gondolas.push({ g, a: i / 8 * 6.283 }); }
    V.wheel = { root, rim, gondolas, ...sign(w, 'wheel') }; }
  /* --- pirate ship --- */
  { const s = RIDES.ship, root = kit.node('ship', null, s.x, 0, s.z), parts = [];
    for (const dz of [-1.7, 1.7]) for (const sx of [-1, 1]) { const leg = B(.3, s.pivot + .5, .3, '#8a5a3a', sx * 1.1, (s.pivot + .5) / 2, dz); leg.rotation.z = -sx * .22; parts.push(leg); }
    parts.push(B(.4, .4, 4.2, '#5a3a22', 0, s.pivot, 0)); pm(parts, root);
    const swing = kit.node('swing', root, 0, s.pivot, 0), boat = kit.node('boat', swing, 0, -s.arm, 0), sp = [];
    for (const dz of [-1.0, 1.0]) sp.push(B(.1, s.arm, .1, '#c9a37a', 0, -s.arm / 2, dz));
    const by = -s.arm;
    sp.push(B(3.6, .5, 1.7, '#7a4a2a', 0, by - .1, 0), B(2.6, .4, 1.4, '#9a5f35', 0, by + .25, 0), B(.12, 1.6, .12, '#5a3a22', 0, by + 1.0, 0), B(.05, 1.0, 1.0, '#ffffff', .06, by + 1.2, .5), B(.5, .25, .05, '#2b2b33', .2, by + 1.65, 0), B(.5, .5, 1.8, '#b98a56', 1.9, by + .15, 0), B(.5, .5, 1.8, '#b98a56', -1.9, by + .15, 0));
    pm(sp, swing);
    V.ship = { root, swing, boat, ...sign(s, 'ship') }; }
  return V;
}
