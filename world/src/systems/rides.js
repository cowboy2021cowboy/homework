/* Rides (v8.5). Boarding needs the 🎟️ ticket (售票处). While riding, the child sits in a seat that moves along a fixed path; the character stays put in the seat and
   the camera follows. A big "下来" button always ends the ride. Each ride shows and says its character (马 / 轮 / 船) as word exposure, never as a score. */
import { RIDES, buildRides } from '../zones/rides.js';
export { RIDES };
export function createRides({ kit, W, audio, fx, say, play, hooks, $ }) {
  const V = buildRides(kit, W), R = { riding: null, t: 0, cool: 0, x: 0, y: 0, z: 0, yaw: 0, count: {}, ca: 0, wa: 0, hint: {} };
  const bar = document.createElement('div'); bar.id = 'rideBar'; bar.hidden = true;
  bar.innerHTML = '<span id="rideChar"></span><div><b id="rideName"></b><small id="rideSub"></small></div><i id="rideLeft"></i><button id="rideStop" class="big">下来</button>';
  document.body.append(bar);
  const el = id => bar.querySelector('#' + id);
  const abs = n => { n.computeWorldMatrix(true); const p = n.getAbsolutePosition(); return [p.x, p.y, p.z]; };
  let seat = null;   /* index of the horse / gondola the child sits in */
  function layout(T) {
    const c = RIDES.carousel, cv = V.carousel; cv.spin.rotation.y = R.ca;
    cv.horses.forEach((h, i) => { h.body.position.y = 1.1 + Math.sin(R.ca * 3 + i * 1.1) * .25; });
    const w = RIDES.wheel, wv = V.wheel;
    wv.gondolas.forEach((g, i) => { const ang = R.wa + i / 8 * 6.2832; g.g.position.set(Math.sin(ang) * w.R, w.hub - Math.cos(ang) * w.R - .55, 0); });
    wv.rim.rotation.z = -R.wa;
    const s = RIDES.ship, sv = V.ship, amp = R.riding && R.riding.id === 'ship' ? R.amp : .1 + .04 * Math.sin(T * .5);
    sv.swing.rotation.z = Math.sin(R.sa || 0) * amp; void c;
  }
  const seatPos = id => {
    if (id === 'carousel') { const h = V.carousel.horses[seat], p = abs(h.body); return [p[0], p[1] + .35, p[2]]; }
    if (id === 'wheel') { const g = V.wheel.gondolas[seat], p = abs(g.g); return [p[0], p[1] - .05, p[2]]; }
    const p = abs(V.ship.boat); return [p[0], p[1] + .25, p[2]];
  };
  function start(id, me) {
    const r = RIDES[id]; let best = 1e9; seat = 0;
    if (id === 'carousel') V.carousel.horses.forEach((h, i) => { const p = abs(h.body), d = Math.hypot(p[0] - r.pad[0], p[2] - r.pad[1]); if (d < best) { best = d; seat = i; } });
    if (id === 'wheel') V.wheel.gondolas.forEach((g, i) => { const p = abs(g.g), d = Math.hypot(p[0] - r.pad[0], p[2] - r.pad[1], p[1]); if (d < best) { best = d; seat = i; } });
    R.riding = { id, r }; R.t = 0; R.amp = 0; R.sa = 0; R.count[id] = (R.count[id] || 0) + 1;
    bar.hidden = false; el('rideChar').textContent = r.word; el('rideName').textContent = r.pic + ' ' + r.zh; el('rideSub').textContent = r.cpy + ' · ' + r.py; el('rideLeft').textContent = r.secs + '″';
    audio.playChar(r.word); audio.win(); fx.burst(r.pad[0], 1.5, r.pad[1], 24, 5); say(r.pic + ' ' + r.zh + '！抓紧啦', 2200);
    const p = seatPos(id); R.x = p[0]; R.y = p[1]; R.z = p[2]; Object.assign(me, { vx: 0, vy: 0, vz: 0, grounded: true });
    hooks.onStart && hooks.onStart(id);
  }
  function stop(me, natural) {
    const rd = R.riding; if (!rd) return; R.riding = null; bar.hidden = true; R.cool = 3;
    Object.assign(me, { x: rd.r.pad[0], y: 0, z: rd.r.pad[1], vx: 0, vy: 0, vz: 0, grounded: true });
    fx.burst(rd.r.pad[0], 1.5, rd.r.pad[1], natural ? 30 : 8, 6); if (natural) { audio.win(); say('好玩吗？再玩一次吧 🎉', 2200); }
    hooks.onDone && hooks.onDone(rd.id, natural);
  }
  R.stop = me => stop(me, false);
  R.update = (dt, me, busy, T) => {
    R.cool = Math.max(0, R.cool - dt);
    R.ca += dt * (R.riding && R.riding.id === 'carousel' ? 1.05 : .22); R.wa += dt * (R.riding && R.riding.id === 'wheel' ? .43 : .1);
    if (R.riding) {
      const id = R.riding.id; R.t += dt; const left = Math.max(0, R.riding.r.secs - R.t); el('rideLeft').textContent = Math.ceil(left) + '″';
      if (id === 'ship') { R.sa += dt * 1.55; const k = Math.min(1, R.t / 5, left / 4); R.amp = .84 * Math.max(0, k); }
      const px = R.x, pz = R.z; layout(T); const p = seatPos(id); R.x = p[0]; R.y = p[1]; R.z = p[2];
      const dx = R.x - px, dz = R.z - pz; if (Math.hypot(dx, dz) > .002) R.yaw = Math.atan2(dx, dz); else if (id !== 'carousel') R.yaw = id === 'ship' ? Math.PI / 2 : 0;
      if (id === 'wheel') R.yaw = 0; if (id === 'ship') R.yaw = Math.PI / 2;
      me.x = R.x; me.y = R.y; me.z = R.z; me.vx = me.vy = me.vz = 0; me.grounded = true;
      if (left <= 0) stop(me, true);
      return true;
    }
    layout(T); R.sa += dt * 1.1;
    const has = play.ticketLeft() > 0;
    for (const id in RIDES) { const v = V[id]; v.tk.setEnabled(!has); v.go.setEnabled(has); v.go.position.y = 3.0 + Math.sin(T * 3) * .08; v.tk.position.y = 3.0 + Math.sin(T * 3) * .08; }
    if (busy || !me.grounded || R.cool > 0) return false;
    for (const id in RIDES) { const r = RIDES[id]; if (Math.hypot(me.x - r.pad[0], me.y * 0 + me.z - r.pad[1]) < 1.15 && Math.abs(me.y) < .5) {
      if (has) { start(id, me); return true; }
      if (!R.hint[id] || T - R.hint[id] > 6) { R.hint[id] = T; say('🎟️ 先去售票处买票哦', 2200); audio.bump(); } } }
    return false;
  };
  el('rideStop').onclick = () => { if (R.onStop) R.onStop(); };
  R.pads = id => RIDES[id].pad;
  return R;
}
