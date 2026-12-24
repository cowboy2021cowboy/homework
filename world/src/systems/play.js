/* The playground (v8.0): six toy stations with a tiny home-made rigid-body engine (circles on the ground, no libraries).
   Bowling, block tower, cannon, moon zone, banana peels, slide. Nothing is scored; the signs give word exposure only. */
const G = 32;
export const PLAY = { cannon: { x: 10, z: -25, tx: 16, tz: -14 }, bowl: { x: 16.5, z: -8 }, tower: { x: 22, z: -16 }, banana: { x: 28, z: -12 }, moon: { x: 18, z: -22, r: 3.6 }, slide: { x: 19, zTop: 5, zBot: -5 } };
export function createPlay({ kit, phys, W, audio, fx, say, low }) {
  const toys = [], stations = {}, peels = [], stars = [];
  const NS = { noShadow: true };
  const pad = (x, z, r, hex, word, hex2) => {
    kit.shade(kit.cyl(r * 2, r * 2 + .5, .12, hex, null, x, .06, z, 28, NS));
    const l = kit.label(word, '', 1.9, 1.1, '#fff0c9', hex2 || '#e5484d', 170); l.position.set(x, 3.0, z - r * .0 - 0); l.billboardMode = 2;
    kit.cyl(.14, .14, 2.4, '#8a5a3a', null, x, 1.3, z, 6, NS); W.signs.push({ word, x, z });
    return l;
  };
  /* ---------- tiny rigid bodies ---------- */
  function addToy(st, kind, x, y, z, r, h, m, mk) {
    const root = kit.node('toy', null, x, y, z), tip = kit.node('tip', root, 0, 0, 0), mesh = mk(tip);
    const t = { st, kind, x, y, z, vx: 0, vy: 0, vz: 0, r, h, m, gy: y, asleep: true, lvl: 0, root, tip, mesh, tipA: 0, ax: 0, az: 0, home: { x, y, z }, hr: 0 };
    toys.push(t); st.toys.push(t); return t;
  }
  function wake(t, vx = 0, vz = 0, vy = 0) { if (!t.asleep) return; t.asleep = false; t.vx += vx; t.vz += vz; t.vy += vy; if (!t.st.t0) t.st.t0 = 0.001; }
  function resetStation(st) {
    for (const t of st.toys) { t.asleep = true; t.x = t.home.x; t.y = t.home.y; t.z = t.home.z; t.vx = t.vy = t.vz = 0; t.tipA = 0; t.tip.rotation.set(0, 0, 0); t.mesh.rotation.set(0, 0, 0); t.root.rotation.set(0, 0, 0); t.root.position.set(t.x, t.y, t.z); }
    st.t0 = 0; st.rest = 0; st.said = false; fx.burst(st.x, 1, st.z, 12, 4); audio.pop();
  }
  /* ---------- 1. bowling (lane along +x) ---------- */
  { const b = PLAY.bowl, st = stations.bowl = { id: 'bowl', x: b.x + 4, z: b.z, toys: [], t0: 0, rest: 0 };
    kit.shade(kit.box(11.5, .08, 2.8, '#f3d9a4', null, b.x + 4.5, .05, b.z, NS)); kit.box(11.5, .1, .12, '#b98a56', null, b.x + 4.5, .1, b.z - 1.45, NS); kit.box(11.5, .1, .12, '#b98a56', null, b.x + 4.5, .1, b.z + 1.45, NS);
    pad(b.x - 1.8, b.z + 2.5, 1.0, '#ffd166', '球', '#7b3fe4');
    addToy(st, 'ball', b.x, .6, b.z, .6, 1.2, 4, n => kit.ball(1.2, '#7b3fe4', n, 0, 0, 0, 1, 1, 1));
    for (let row = 0; row < 3; row++) for (let k = 0; k <= row; k++) addToy(st, 'pin', b.x + 8 + row * .7, 0, b.z + (k - row / 2) * .65, .22, 1.0, 1, n => { const g = kit.node('p', n, 0, 0, 0); kit.cyl(.28, .4, .6, '#ffffff', g, 0, .3, 0, 10, NS); kit.cyl(.2, .28, .35, '#ffffff', g, 0, .78, 0, 10, NS); kit.ball(.28, '#ffffff', g, 0, 1.0, 0, 1, 1, 1, NS); kit.cyl(.29, .29, .08, '#e5484d', g, 0, .7, 0, 10, NS); return g; });
    st.toys.forEach(t => { t.home.y = 0; if (t.kind === 'ball') t.home.y = .6; });
  }
  /* ---------- 2. block tower ---------- */
  { const c = PLAY.tower, st = stations.tower = { id: 'tower', x: c.x, z: c.z, toys: [], t0: 0, rest: 0 }; pad(c.x, c.z + 3.2, 1.0, '#ffd166', '塔', '#3b82f6');
    kit.shade(kit.cyl(6.4, 6.8, .1, '#d7e8c8', null, c.x, .05, c.z, 24, NS));
    const cols = ['#ff8fb8', '#7ac3e8', '#ffd166'];
    for (let l = 0; l < 3; l++) for (let i = 0; i < 4; i++) { const t = addToy(st, 'block', c.x + (i % 2 - .5) * .95, l * .9 + .45, c.z + (Math.floor(i / 2) - .5) * .95, .5, .9, 1.2, n => kit.box(.9, .9, .9, cols[(l + i) % 3], n, 0, 0, 0, NS)); t.lvl = l; t.home.y = l * .9 + .45; t.gy = .45; }
  }
  /* ---------- 3. cannon ---------- */
  const C = PLAY.cannon, cdx = C.tx - C.x, cdz = C.tz - C.z, cd = Math.hypot(cdx, cdz), cux = cdx / cd, cuz = cdz / cd; let cannonCool = 0, cannonKick = 0; const cannonNode = kit.node('cannon', null, C.x, 0, C.z);
  { pad(C.x, C.z, 1.6, '#ffb36b', '炮', '#e5484d'); kit.cyl(.9, 1.2, .5, '#555d6b', cannonNode, 0, .35, 0, 12, NS); const barrel = kit.node('barrel', cannonNode, 0, .9, 0); barrel.rotation.y = Math.atan2(cdx, cdz); const bm = kit.node('bm', barrel, 0, 0, 0); bm.rotation.x = Math.PI / 2 - .85; kit.cyl(.9, 1.1, 1.8, '#3d4350', bm, 0, .9, 0, 14, NS); kit.cyl(1.2, 1.2, .25, '#e5484d', bm, 0, 1.8, 0, 14, NS); cannonNode.barrel = bm;
    kit.shade(kit.cyl(5.4, 5.8, .1, '#9be0a8', null, C.tx, .05, C.tz, 28, NS)); kit.cyl(3.4, 3.4, .12, '#ffffff', null, C.tx, .07, C.tz, 28, { glow: .6, noShadow: true }); kit.cyl(1.4, 1.4, .14, '#e5484d', null, C.tx, .09, C.tz, 20, { glow: .6, noShadow: true }); }
  /* ---------- 4. moon zone ---------- */
  const M = PLAY.moon; { kit.shade(kit.cyl(M.r * 2, M.r * 2 + .4, .1, '#c9bdf5', null, M.x, .05, M.z, 28, NS)); const dome = kit.ball(M.r * 2, '#cdbcff', null, M.x, 0, M.z, 1, 1, 1, { alpha: .16, glow: .7, noShadow: true }); dome.isPickable = false; pad(M.x, M.z + M.r + .8, .9, '#ffd166', '月', '#7b3fe4');
    for (let i = 0; i < 9; i++) { const s = kit.ball(.35, '#fff6a8', null, M.x, 3, M.z, 1, 1, 1, { glow: .9, noShadow: true }); stars.push({ s, a: i / 9 * 6.283, r: 1 + (i % 3), ph: i }); } }
  /* ---------- 5. banana peels ---------- */
  const B = PLAY.banana; { kit.shade(kit.cyl(6, 6.4, .1, '#fff2b0', null, B.x, .05, B.z, 24, NS)); pad(B.x, B.z + 3.4, .9, '#ffd166', '蕉', '#e5a400');
    for (const [dx, dz] of [[-1.3, -.6], [1.2, 0.4], [0, 1.4]]) { const n = kit.node('peel', null, B.x + dx, 0, B.z + dz); for (let k = 0; k < 4; k++) { const f = kit.node('f', n, 0, .05, 0); f.rotation.y = k * Math.PI / 2; kit.box(.22, .06, .7, '#ffd23f', f, 0, .06, .35, NS).rotation.x = -.2; } kit.cyl(.18, .18, .1, '#fff2b0', n, 0, .1, 0, 8, NS); peels.push({ n, x: B.x + dx, z: B.z + dz, off: 0 }); } }
  /* ---------- 6. slide (stairs up, slab down) ---------- */
  const S = PLAY.slide; { const sx = S.x, H = 4.05;
    for (let i = 0; i < 9; i++) { const top = .45 * (i + 1), z0 = S.zBot + i * 1.1 + .1; phys.addBox({ minx: sx - 3.2, maxx: sx - 1.0, miny: top - .4, maxy: top, minz: z0, maxz: z0 + 1.1 }); kit.shade(kit.box(2.2, .4, 1.1, i % 2 ? '#f5d9a0' : '#e8c27a', null, sx - 2.1, top - .2, z0 + .55, NS)); }
    const pz0 = S.zBot + 9 * 1.1 + .1; phys.addBox({ minx: sx - 3.2, maxx: sx + 1.2, miny: H - .4, maxy: H, minz: pz0, maxz: pz0 + 3.2 }); kit.shade(kit.box(4.4, .4, 3.2, '#ff8fb8', null, sx - 1, H - .2, pz0 + 1.6, NS)); for (const px of [-3.1, 1.1]) kit.cyl(.2, .2, H, '#8a5a3a', null, sx + px, H / 2, pz0 + 3.0, 6, NS);
    const n = 20, run = pz0 - (S.zBot - 1.0), dz = run / n;   /* collision steps of .2, drawn as one smooth slab */
    for (let i = 0; i < n; i++) { const top = H - .2 * (i + 1), z1 = pz0 - i * dz, z0 = z1 - dz; phys.addBox({ minx: sx + .1, maxx: sx + 1.2 - .0, miny: Math.max(0, top - .3), maxy: Math.max(.05, top), minz: z0, maxz: z1, slide: true }); }
    const len = Math.hypot(run, H), slab = kit.box(1.5, .14, len, '#ffb347', null, sx + .65, H / 2 - .05, (pz0 + S.zBot - 1.0) / 2, NS); slab.rotation.x = Math.atan2(H, run); kit.shade(slab);
    for (const px of [-.05, 1.35]) { const r = kit.box(.1, .3, len, '#ff6b6b', null, sx + .65 + (px - .65), H / 2 + .15, (pz0 + S.zBot - 1.0) / 2, NS); r.rotation.x = Math.atan2(H, run); kit.shade(r); }
    pad(sx + .65, S.zBot - 3.3, .9, '#ffd166', '滑', '#3b82f6'); }
  /* ---------- toys bought in the shop: they live in the yard in front of the house and are always playable ---------- */
  const yard = stations.yard = { id: 'yard', x: -8, z: 0, toys: [], t0: 0, rest: 0 };
  const TOYMK = {
    ball: [.5, 1, 1.2, n => { kit.ball(1, '#ffffff', n, 0, 0, 0, 1, 1, 1, NS); for (const [a, b, c] of [[0, 1, 0], [.9, .3, .3], [-.9, .3, .3], [.3, -.3, .9], [-.3, -.3, -.9]]) kit.ball(.35, '#2b2b2b', n, a * .42, b * .42 + 0, c * .42, 1, 1, .4, NS); }, 'ball'],
    beach: [.7, 1.4, 1, n => { kit.ball(1.4, '#ff8fb8', n, 0, 0, 0, 1, 1, 1, NS); for (const [a, c] of [['#ffd166', 0], ['#7ac3e8', 1.57]]) { const b = kit.cyl(.5, .5, 1.43, a, n, 0, 0, 0, 14, NS); b.rotation.x = c; b.scaling.set(1.35, 1, .25); } }, 'ball'],
    bear: [.5, 1.0, 1, n => { kit.ball(.9, '#b07a4a', n, 0, 0, 0, 1, 1, 1, NS); kit.ball(.62, '#b07a4a', n, 0, .62, 0, 1, 1, 1, NS); for (const x of [-.26, .26]) kit.ball(.24, '#b07a4a', n, x, .98, 0, 1, 1, 1, NS); kit.ball(.2, '#f3dcb8', n, 0, .56, .3, 1, .8, .6, NS); kit.ball(.07, '#222', n, -.13, .7, .27, 1, 1, 1, NS); kit.ball(.07, '#222', n, .13, .7, .27, 1, 1, 1, NS); }, 'block'],
    duck: [.45, .9, .8, n => { kit.ball(.8, '#ffd23f', n, 0, 0, 0, 1, .85, 1.1, NS); kit.ball(.5, '#ffd23f', n, 0, .55, .25, 1, 1, 1, NS); kit.box(.28, .09, .22, '#ff8a00', n, 0, .5, .55, NS); kit.ball(.07, '#222', n, -.12, .68, .46, 1, 1, 1, NS); kit.ball(.07, '#222', n, .12, .68, .46, 1, 1, 1, NS); }, 'block'],
  };
  function addYardToy(kind, i) {
    const d = TOYMK[kind]; if (!d || toys.some(o => o.st === yard && o.tag === kind)) return null;
    const x = yard.x, z = -3.6 + i * 1.7, y = d[0], t0 = addToy(yard, d[4], x, y, z, d[0], d[1], d[2], n => { const g = kit.node('ty', n, 0, 0, 0); d[3](g); return g; });
    t0.tag = kind; t0.home.y = y; return t0;
  }
  /* ---------- per step ---------- */
  const until = {}, lockIcons = {}; let t = 0;
  let ticketUntil = 0; const isOpen = id => id === 'yard' || ticketUntil > t || (until[id] || 0) > t, unlock = (id, secs) => { until[id] = t + secs; }, ticket = secs => { ticketUntil = Math.max(ticketUntil, t) + secs; }, ticketLeft = () => Math.max(0, ticketUntil - t);
  const ICON = { bowl: [14.7, -5.5], tower: [22, -12.8], cannon: [10, -25], moon: [18, -17.6], banana: [28, -8.6], slide: [19.65, -8.3] };
  for (const id in ICON) { const l = kit.label('🔒', '', 1.1, 1.1, '#fff0c9', '#8a5a3a', 170); l.position.set(ICON[id][0], 4.1, ICON[id][1]); l.billboardMode = 2; lockIcons[id] = l; }
  let spinA = 0, spinT = 0, pose = null, poseT = 0;
  function playerToy(me, tt) {
    const sp = Math.hypot(me.vx, me.vz);
    const dx = tt.x - me.x, dz = tt.z - me.z, d = Math.hypot(dx, dz), R = tt.r + .45;
    if (d < R && tt.y < me.y + 1.7 && tt.y + tt.h > me.y) {
      const nx = d > .001 ? dx / d : 1, nz = d > .001 ? dz / d : 0; tt.x = me.x + nx * R; tt.z = me.z + nz * R;
      if (sp > 1.2) { const k = tt.kind === 'ball' ? .8 : tt.kind === 'pin' ? .9 : .8; if (tt.asleep) wake(tt); tt.vx = nx * sp * k; tt.vz = nz * sp * k; if (tt.kind === 'ball') { audio.bump(); } }
    }
  }
  function update(dt, me, yaw, blocked, zone = 'park') {
    const inPark = zone === 'park';
    t += dt; cannonCool -= dt; cannonKick = Math.max(0, cannonKick - dt * 3);
    if (blocked) { me.gscale = 1; return {}; }
    const out = {};
    /* moon: low gravity inside the bubble, kept until we touch down */
    const inMoon = inPark && isOpen('moon') && Math.hypot(me.x - M.x, me.z - M.z) < M.r && me.y < 14;
    if (inMoon) { if (!me.gscale || me.gscale === 1) say('月亮上，跳得好高！', 1800); me.gscale = .28; } else if (me.grounded) me.gscale = 1;
    /* cannon */
    if (inPark && isOpen('cannon') && me.grounded && cannonCool <= 0 && Math.hypot(me.x - C.x, me.z - C.z) < 1.25 && !me.slip) {
      const T = 2 * 17 / G, vh = (cd - .3) / T; me.vx = cux * vh; me.vz = cuz * vh; me.vy = 17; me.grounded = false; me.on = null; me.launch = 4; me.air = false; me.noCut = true; cannonCool = 2.2; cannonKick = 1;
      audio.boing(); audio.bump(); fx.burst(C.x, 1.2, C.z, 28, 6); say('发射！', 1500); out.yaw = Math.atan2(cux, cuz);
    }
    /* banana: slip, spin, slide */
    for (const p of peels) { if (p.off > 0) { p.off -= dt; if (p.off <= 0) p.n.setEnabled(true); continue; } if (inPark && isOpen('banana') && me.grounded && !me.slip && Math.hypot(me.x - p.x, me.z - p.z) < .75) {
      const h = Math.atan2(Math.sin(yaw), Math.cos(yaw)), dxh = Math.sin(yaw), dzh = Math.cos(yaw); me.vx = dxh * 9; me.vz = dzh * 9; me.vy = 6.5; me.grounded = false; me.on = null; me.slip = 1.25; void h; spinT = 1.25; poseT = 1.25; pose = 'dance'; p.off = 3.5; p.n.setEnabled(false); audio.boing(); say('哎呀，滑倒啦！', 1600); fx.burst(p.x, .4, p.z, 14, 4); } }
    /* slide: on a slide step => glide downhill (toward -z) */
    if (inPark && isOpen('slide') && me.on && me.on.slide && !(me.slip > .3)) { me.slip = .22; me.vx = 0; me.vz = -9; pose = 'sit'; poseT = .35; out.yaw = Math.PI; if (!out.said) { out.said = 1; } }
    if (poseT > 0) { poseT -= dt; if (poseT <= 0) pose = null; }
    if (spinT > 0) { spinT -= dt; spinA += dt * 11; if (spinT <= 0) spinA = 0; }
    /* toys */
    for (const tt of toys) if (isOpen(tt.st.id) && (tt.st.id === 'yard' ? zone === 'home' : inPark)) playerToy(me, tt);
    for (const st of Object.values(stations)) {
      for (const tt of st.toys) if (tt.asleep && tt.lvl > 0 && !st.toys.some(o => o.lvl === tt.lvl - 1 && o.asleep && Math.hypot(o.x - tt.x, o.z - tt.z) < 1.0)) wake(tt, (Math.random() - .5) * 1.5, (Math.random() - .5) * 1.5);
    }
    for (const tt of toys) {
      if (tt.asleep) continue;
      tt.vy -= G * dt; tt.y += tt.vy * dt; if (tt.y <= tt.gy + (tt.kind === 'ball' ? 0 : 0)) { tt.y = Math.max(tt.y, tt.gy); if (tt.vy < -2) tt.vy = -tt.vy * .22; else tt.vy = 0; }
      const onGround = tt.y <= tt.gy + .02, fr = tt.kind === 'ball' ? .5 : 2.6; if (onGround) { const k = Math.max(0, 1 - fr * dt); tt.vx *= k; tt.vz *= k; }
      tt.x += tt.vx * dt; tt.z += tt.vz * dt;
      const rr = Math.hypot(tt.x, tt.z); if (rr > 34) { const nx = tt.x / rr, nz = tt.z / rr, vn = tt.vx * nx + tt.vz * nz; if (vn > 0) { tt.vx -= 1.6 * vn * nx; tt.vz -= 1.6 * vn * nz; } tt.x = nx * 34; tt.z = nz * 34; }
      for (const o of tt.st.toys) { if (o === tt) continue; if (o.y + o.h < tt.y || tt.y + tt.h < o.y) continue;
        const dx = tt.x - o.x, dz = tt.z - o.z, d = Math.hypot(dx, dz), R = tt.r + o.r; if (d >= R || d < .0001) continue;
        const nx = dx / d, nz = dz / d, rel = (tt.vx - o.vx) * nx + (tt.vz - o.vz) * nz;
        if (rel < 0) { const imp = -(1.4) * rel / (1 / tt.m + 1 / o.m); tt.vx += nx * imp / tt.m; tt.vz += nz * imp / tt.m; if (o.asleep) { if (imp / o.m > .5) { wake(o); o.vx -= nx * imp / o.m; o.vz -= nz * imp / o.m; o.vy = 1.5 + Math.random(); } } else { o.vx -= nx * imp / o.m; o.vz -= nz * imp / o.m; } }
        const push = (R - d); if (o.asleep) { tt.x += nx * push; tt.z += nz * push; } else { tt.x += nx * push / 2; tt.z += nz * push / 2; o.x -= nx * push / 2; o.z -= nz * push / 2; }
      }
      if (tt.kind === 'pin' && tt.tipA < 1.45) tt.tipA = Math.min(1.5, tt.tipA + dt * 4.5);
    }
    /* stations: strike message, auto reset */
    for (const st of Object.values(stations)) if (st.t0) {
      st.t0 += dt; const moving = st.toys.some(o => !o.asleep && (Math.hypot(o.vx, o.vz) > .5 || o.vy > .5 || o.y > o.gy + .05));
      st.rest = moving ? 0 : st.rest + dt;
      if (st === stations.bowl && !st.said) { const down = st.toys.filter(o => o.kind === 'pin' && !o.asleep).length; if (st.rest > .8 && down) { st.said = true; if (down === 6) { audio.win(); fx.burst(st.x, 1.5, st.z, 50, 8); say('🎳 全倒！太棒了！', 2600); } else say('倒了 ' + down + ' 个！再来一次', 2000); } }
      if ((st.rest > 2.8 && st.t0 > 2) || st.t0 > 14 || st.toys.some(o => o.y < -3)) resetStation(st);
    }
    return out;
  }
  function render(T, dt) {
    for (const tt of toys) {
      tt.root.position.set(tt.x, tt.y, tt.z);
      if (tt.kind === 'pin') { if (Math.hypot(tt.vx, tt.vz) > .3) tt.dir = Math.atan2(tt.vx, tt.vz); tt.root.rotation.y = tt.dir || 0; tt.tip.rotation.x = tt.tipA; tt.root.position.y = tt.y + Math.sin(tt.tipA) * tt.r; }
      else if (tt.kind === 'ball') { const sp = Math.hypot(tt.vx, tt.vz); if (sp > .05) { tt.root.rotation.y = Math.atan2(tt.vx, tt.vz); tt.mesh.rotation.x += sp * dt / tt.r; } }
      else if (!tt.asleep) { const sp = Math.hypot(tt.vx, tt.vz) + Math.abs(tt.vy); tt.ax += (sp > .4 ? sp * dt * .9 : 0); tt.mesh.rotation.x = tt.ax; tt.mesh.rotation.z = tt.ax * .6; }
    }
    for (const id in lockIcons) { const on = !isOpen(id); lockIcons[id].setEnabled(on); if (on) lockIcons[id].position.y = 4.1 + Math.sin(T * 2.5) * .12; }
    cannonNode.barrel.scaling.y = 1 - cannonKick * .15;
    for (const s of stars) { s.s.position.set(M.x + Math.cos(s.a + T * .4) * s.r, 2.5 + Math.sin(T * 1.3 + s.ph) * 1.2 + (s.ph % 3) * .8, M.z + Math.sin(s.a + T * .4) * s.r); }
  }
  return { unlock, ticket, ticketLeft, addYardToy, isOpen, update, render, toys, stations, get spin() { return spinA; }, get pose() { return pose; }, PLAY };
}
