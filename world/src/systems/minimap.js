/* Mini map + big map (v8.5). The small round map (top-left) turns with the camera: up is where you look. It shows the nearby places, the ⭐ you can still collect,
   and a red pin for the current goal (the main-story step, or a place you tapped on the big map); a goal that is far away is drawn as an arrow on the rim,
   with the distance under the map. Tap the small map to open the big map (north up, every place with its name, tap a place to set it as the goal). */
import { SHOPS } from '../zones/shops.js';
import { LOCKER } from '../zones/locker.js';
import { RIDES } from '../zones/rides.js';
import { STATION } from '../zones/learn.js';
import { PLAY } from './play.js';
import { ISLANDS, stationDoor } from './islands.js';
import { ARCADE } from '../zones/arcade.js';
import { HUNTS } from './hunt.js';
export const PLACES = () => [
  { e: '🏠', n: '我家', x: -15, z: 0, i: 'home' }, { e: '🪞', n: '衣柜', x: -18.2, z: 3.6, i: 'home' }, { e: '🗄️', n: '储物柜', x: LOCKER.door[0], z: LOCKER.door[1], k: 'locker', i: 'home' },
  { e: '📖', n: '字亭', x: STATION.x, z: STATION.z, k: 'learn', i: 'home' }, { e: '🧱', n: '盖房子', x: 0, z: -15, i: 'home' },
  ...Object.keys(ISLANDS).map(id => { const d = stationDoor(id); return { e: '🚉', n: '车站', x: d[0], z: d[1], k: 'station', i: id }; }),
  ...Object.keys(SHOPS).map(k => ({ e: SHOPS[k].pic, n: SHOPS[k].zh, x: SHOPS[k].door[0], z: SHOPS[k].door[1], k: 'shop', i: SHOPS[k].island })),
  ...Object.keys(RIDES).map(k => ({ e: RIDES[k].pic, n: RIDES[k].zh, x: RIDES[k].pad[0], z: RIDES[k].pad[1], k: 'ride', i: 'park' })),
  { e: '🎳', n: '保龄球', x: PLAY.bowl.x, z: PLAY.bowl.z, k: 'gate', i: 'park' }, { e: '🗼', n: '积木塔', x: PLAY.tower.x, z: PLAY.tower.z, k: 'gate', i: 'park' }, { e: '💥', n: '弹射炮', x: PLAY.cannon.x, z: PLAY.cannon.z, k: 'gate', i: 'park' },
  { e: '🌙', n: '月亮区', x: PLAY.moon.x, z: PLAY.moon.z, k: 'gate', i: 'park' }, { e: '🍌', n: '香蕉皮', x: PLAY.banana.x, z: PLAY.banana.z, k: 'gate', i: 'park' }, { e: '🛝', n: '滑梯', x: 16.9, z: -4.2, k: 'gate', i: 'park' },
  ...Object.values(ARCADE).map(a => ({ e: '🎮', n: a.zh, x: a.door[0], z: a.door[1], k: 'game', i: a.island })), ...Object.keys(HUNTS).map(k => ({ e: HUNTS[k].pic, n: HUNTS[k].zh, x: HUNTS[k].x, z: HUNTS[k].z, k: 'hunt', i: k })),
  { e: '🚗', n: '小车', x: 27, z: 0, i: 'cars' }, { e: '🏃', n: '跑酷', x: 43.5, z: 0, far: true, i: 'home' },
];
export function createMap({ $, W, st, getMe, getYaw, pets, story, isl }) {
  const M = { goal: null, pinned: false, big: false };
  const mini = $('mini'), big = $('bigMap'), bc = $('bigCanvas'), mg = mini.getContext('2d'), bg = bc.getContext('2d'), dist = $('miniDist');
  const ALL = PLACES(), here = () => ALL.filter(p => p.i === isl.cur);
  const RM = 21;            /* metres from the centre to the rim of the small map */
  const sizeCanvas = (cv, css) => { const d = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(css * d); cv.height = Math.round(css * d); cv.style.width = css + 'px'; cv.style.height = css + 'px'; return d; };
  let dpr = sizeCanvas(mini, mini.clientWidth || 112), bdpr = 1;
  const ink = { g: '#8fd47b', plaza: '#f3e3b0', play: '#bfe6a6', fair: '#f6d8e8' };
  const star = (g, x, y, r, col, a = 1) => { g.save(); g.globalAlpha = a; g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = r * .35; g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .45 : r, an = i / 10 * 6.283 - 1.57; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); g.stroke(); g.fill(); g.restore(); };
  const goalNow = () => { const g = M.goal || (story && story.cur() && story.cur().goal) || null; if (!g || !g.isl || g.isl === isl.cur) return g;
    const d = stationDoor(isl.cur); return { x: d[0], z: d[1], n: '车站 → ' + ISLANDS[g.isl].zh, isl: isl.cur }; };
  M.setGoal = (g, pin = true) => { M.goal = g; M.pinned = pin; };
  M.clearGoal = () => { M.goal = null; M.pinned = false; };
  M.goalInfo = () => { const g = goalNow(), me = getMe(); if (!g) return null; return { n: g.n, d: Math.hypot(g.x - me.x, g.z - me.z), x: g.x, z: g.z }; };
  const stars = () => isl.cur !== 'home' ? [] : W.pickups.filter(p => !p.got && Math.abs(p.x) < 40 && Math.abs(p.z) < 40);
  M.starsLeft = () => stars().length;
  /* ---- small map (heading up) ---- */
  function drawMini(T) {
    const g = mg, S = mini.width, c = S / 2, sc = c / RM, me = getMe(), yaw = getYaw(), sn = Math.sin(yaw), cs = Math.cos(yaw);
    const P = (x, z) => { const dx = x - me.x, dz = z - me.z; return [c + (dx * cs - dz * sn) * sc, c - (dx * sn + dz * cs) * sc]; };
    g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(c, c, c - 1, 0, 6.283); g.clip(); g.fillStyle = ink.g; g.fillRect(0, 0, S, S);
    const rect = (x0, z0, x1, z1, col) => { const a = P(x0, z0), b = P(x1, z0), d = P(x1, z1), e = P(x0, z1); g.fillStyle = col; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...d); g.lineTo(...e); g.closePath(); g.fill(); };
    const cu = isl.cur; if (cu === 'home') { const [px, py] = P(0, 0); g.fillStyle = ink.plaza; g.beginPath(); g.arc(px, py, 14 * sc, 0, 6.283); g.fill(); rect(-20, -5, -10, 5, '#e9c9a0'); rect(-6, -21, 6, -9, '#f0dca0'); }
    if (cu === 'park') { rect(8, -32, 34, 8, ink.play); rect(6, 14, 22, 31, ink.fair); }
    for (const k in SHOPS) if (SHOPS[k].island === cu) { const s = SHOPS[k]; rect(s.x - s.w / 2, s.z - s.d / 2, s.x + s.w / 2, s.z + s.d / 2, s.roof); }
    g.font = Math.round(S * .115) + 'px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of here()) { if (p.far) continue; const [x, y] = P(p.x, p.z); if (Math.hypot(x - c, y - c) < c - 6) g.fillText(p.e, x, y); }
    for (const p of stars()) { const [x, y] = P(p.x, p.z); if (Math.hypot(x - c, y - c) < c - 4) star(g, x, y, S * .042 * (1 + Math.sin(T * 4 + p.x) * .12), '#ffc400'); }
    const gl = goalNow(); let far = false;
    if (gl) { let [x, y] = P(gl.x, gl.z); const dx = x - c, dy = y - c, dd = Math.hypot(dx, dy), lim = c - 9;
      if (dd > lim) { far = true; x = c + dx / dd * lim; y = c + dy / dd * lim; g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx) + Math.PI / 2); g.fillStyle = '#e5484d'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -8 * dpr); g.lineTo(7 * dpr, 6 * dpr); g.lineTo(0, 3 * dpr); g.lineTo(-7 * dpr, 6 * dpr); g.closePath(); g.stroke(); g.fill(); g.restore(); }
      else { const r = (7 + Math.sin(T * 5) * 2) * dpr; g.strokeStyle = '#e5484d'; g.lineWidth = 2.5 * dpr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); g.fillStyle = '#e5484d'; g.beginPath(); g.arc(x, y, 3.5 * dpr, 0, 6.283); g.fill(); } }
    /* me: panda arrow in the centre, pointing up */
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1b1b22'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(c, c - 8 * dpr); g.lineTo(c + 6 * dpr, c + 7 * dpr); g.lineTo(c, c + 3 * dpr); g.lineTo(c - 6 * dpr, c + 7 * dpr); g.closePath(); g.fill(); g.stroke();
    g.restore(); g.strokeStyle = '#ffffff'; g.lineWidth = 3 * dpr; g.beginPath(); g.arc(c, c, c - 1.5 * dpr, 0, 6.283); g.stroke();
    const gi = M.goalInfo(); dist.textContent = gi ? (gi.d < 4 ? '到啦！' : gi.n + ' ' + Math.round(gi.d) + '米') : '';
    void far;
  }
  /* ---- big map (north up) ---- */
  const BR = 38;
  function drawBig(T) {
    const g = bg, S = bc.width, c = S / 2, sc = c / BR, me = getMe(), X = x => c + x * sc, Z = z => c - z * sc;
    g.clearRect(0, 0, S, S); g.fillStyle = ink.g; g.beginPath(); g.arc(c, c, c - 2, 0, 6.283); g.fill(); g.save(); g.clip();
    const cu = isl.cur; if (cu === 'home') { g.fillStyle = ink.plaza; g.beginPath(); g.arc(X(0), Z(0), 14 * sc, 0, 6.283); g.fill(); }
    const rect = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(X(x0), Z(z1), (x1 - x0) * sc, (z1 - z0) * sc); };
    if (cu === 'home') { rect(-20, -5, -10, 5, '#e9c9a0'); rect(-6, -21, 6, -9, '#f0dca0'); } if (cu === 'park') { rect(8, -32, 34, 8, ink.play); rect(6, 14, 22, 31, ink.fair); }
    for (const k in SHOPS) if (SHOPS[k].island === cu) { const s = SHOPS[k]; rect(s.x - s.w / 2, s.z - s.d / 2, s.x + s.w / 2, s.z + s.d / 2, s.roof); }
    g.font = Math.round(S * .055) + 'px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of stars()) star(g, X(p.x), Z(p.z), S * .016, '#ffc400');
    for (const p of here()) { let x = X(p.x), y = Z(p.z); if (p.far) { x = S - 24 * bdpr; y = Z(0); } g.fillStyle = '#000'; g.fillText(p.e, x, y); }
    g.font = 'bold ' + Math.round(S * .03) + 'px system-ui,"PingFang SC","Noto Sans CJK SC",sans-serif'; g.lineWidth = 4; g.strokeStyle = '#fff'; g.fillStyle = '#234b40';
    for (const p of here()) { let x = X(p.x), y = Z(p.z) + S * .045; if (p.far) { x = S - 36 * bdpr; y = Z(0) + S * .05; } g.strokeText(p.n, x, y); g.fillText(p.n, x, y); }
    const gl = goalNow(); if (gl) { const x = gl.x > BR ? S - 24 * bdpr : X(gl.x), y = gl.x > BR ? Z(0) : Z(gl.z), r = (S * .03 + Math.sin(T * 5) * 3); g.strokeStyle = '#e5484d'; g.lineWidth = 4 * bdpr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); }
    const yw = getYaw(); g.save(); g.translate(X(me.x), Z(me.z)); g.rotate(yw); g.fillStyle = '#fff'; g.strokeStyle = '#1b1b22'; g.lineWidth = 3 * bdpr; g.beginPath(); g.moveTo(0, -S * .028); g.lineTo(S * .02, S * .022); g.lineTo(0, S * .01); g.lineTo(-S * .02, S * .022); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.restore();
    $('bigInfo').textContent = ISLANDS[isl.cur].pic + ' ' + ISLANDS[isl.cur].zh + (isl.cur === 'home' ? ' · ⭐ 还有 ' + stars().length + ' 个星星' : '') + ' · 点一个地方，小地图就带你去';
  }
  M.open = () => { M.big = true; big.hidden = false; bdpr = sizeCanvas(bc, Math.min(Math.round(Math.min(innerWidth, innerHeight) * .82), 460)); drawBig(0); };
  M.close = () => { M.big = false; big.hidden = true; };
  mini.onclick = () => M.big ? M.close() : M.open(); $('bigX').onclick = M.close;
  $('bigClear').onclick = () => { M.clearGoal(); drawBig(0); };
  bc.onclick = e => {
    const r = bc.getBoundingClientRect(), S = bc.width, px = (e.clientX - r.left) / r.width * S, py = (e.clientY - r.top) / r.height * S, c = S / 2, sc = c / BR; let best = null, bd = S * .07;
    for (const p of here()) { const x = p.far ? S - 24 * bdpr : c + p.x * sc, y = p.far ? c : c - p.z * sc, d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = p; } }
    if (best) { M.setGoal({ x: best.x, z: best.z, n: best.n }); drawBig(0); M.close(); } };
  let acc = 0; M.update = (dt, T) => { acc += dt; if (acc < .1) return; acc = 0; if (M.pinned) { const gi = M.goalInfo(); if (gi && gi.d < 3) M.clearGoal(); } drawMini(T); if (M.big) drawBig(T); };
  M.draw = T => { drawMini(T || 0); };
  return M;
}
