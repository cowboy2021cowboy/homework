/* Stations and the travel map (v9.0). Every island has a station; the ring in front of its door opens the world map. Pick an island, the train (or boat) goes
   "ding-ding" for about three seconds, and you step off at that island's station. Travel is free: coins are for things you want, not for getting around. */
import { ISLANDS, arrival, stationDoor } from './islands.js';
export function buildStation(kit, id) {
  const NS = { noShadow: true }, s = ISLANDS[id].station, n = kit.node('station', null, s[0], 0, s[1]);
  kit.shade(kit.box(7, .35, 4.2, '#e6d3b0', n, 0, .17, 0)); kit.box(7.2, .12, 4.4, '#8a6a46', n, 0, .35, 0, NS);
  for (const x of [-3.2, 3.2]) kit.box(.28, 3.4, .28, '#7b3fe4', n, x, 1.9, 1.6, NS);
  kit.box(7.6, .3, 4.6, '#7b3fe4', n, 0, 3.7, 0, NS); kit.box(7.2, .12, 4.4, '#ffd166', n, 0, 3.55, 0, NS);
  const l = kit.label('车站', '', 3.2, 1.1, '#fff0c9', '#7b3fe4', 130); l.parent = n; l.position.set(0, 4.7, 1.9); l.billboardMode = 2;
  const p = kit.label('chē zhàn', '', 2.6, .6, '#fff0c9', '#3b82f6', 64); p.parent = n; p.position.set(0, 3.95, 1.9); p.billboardMode = 2;
  const tr = kit.label(id === 'candy' || id === 'home' ? '🚂' : '🚃', '', 1.3, 1.3, '#ffffff', '#000', 220); tr.parent = n; tr.position.set(3.6, 2.2, -1.2); tr.billboardMode = 2;
  const bench = kit.box(2.4, .2, .7, '#8a5a3a', n, -1.6, .8, -.4, NS); void bench; kit.box(2.4, .5, .12, '#8a5a3a', n, -1.6, 1.15, -.75, NS);
  const d = stationDoor(id); kit.shade(kit.torus(2.0, .14, '#7ac36a', null, d[0], .12, d[1], { glow: .8, noShadow: true }));
  const ar = kit.node('ring', null, d[0], 0, d[1]); const bell = kit.label('🔔', '', .9, .9, '#ffffff', '#000', 160); bell.parent = ar; bell.position.set(0, 2.3, 0); bell.billboardMode = 7;
  return n;
}
export function createTravel({ $, isl, say, audio, fx, getMe, onArrive, story, badge }) {
  const T = { open: false, trip: null };
  const ov = document.createElement('div'); ov.id = 'travel'; ov.className = 'overlay'; ov.hidden = true;
  ov.innerHTML = '<div class="box"><div class="sTop"><span>🗺️</span><h2>去哪里？</h2></div><div id="travelGrid"></div><button id="travelX" class="gbtn go">不去了</button></div>';
  const trip = document.createElement('div'); trip.id = 'trip'; trip.hidden = true; trip.innerHTML = '<div id="tripVeh">🚂</div><div id="tripName"></div><div id="tripPy"></div>';
  document.body.append(ov, trip);
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  function fill() {
    const g = $('travelGrid'); g.innerHTML = '';
    for (const id in ISLANDS) { const I = ISLANDS[id], here = id === isl.cur, b = mk('button', 'item travelCard' + (here ? ' here' : ''));
      b.append(mk('span', 'ti', I.pic), mk('b', '', I.zh), mk('small', '', I.py), mk('small', 'ab', here ? '你在这里' : I.about), mk('i', 'st', badge ? badge(id) : ''));
      if (!here) b.onclick = () => depart(id); else b.disabled = true; g.append(b); }
  }
  T.show = () => { if (T.trip) return; fill(); ov.hidden = false; T.open = true; audio.pop(); };
  T.hide = () => { ov.hidden = true; T.open = false; };
  $('travelX').onclick = () => { T.hide(); T.cool = 2; };
  function depart(id) {
    T.hide(); const I = ISLANDS[id], veh = id === 'home' || id === 'candy' ? '🚂' : '🚃';
    $('tripVeh').textContent = veh; $('tripName').textContent = I.pic + ' ' + I.zh; $('tripPy').textContent = I.py; trip.hidden = false; trip.classList.remove('arrive'); void trip.offsetWidth; trip.classList.add('go');
    T.trip = { id, t: 0, done: false }; audio.win();
  }
  T.cool = 0; T.modal = () => T.open || !!T.trip;
  T.update = (dt, me, busy) => {
    T.cool = Math.max(0, T.cool - dt);
    if (T.trip) { T.trip.t += dt; if (!T.trip.done && T.trip.t > 1.7) { T.trip.done = true; const id = T.trip.id; isl.go(id); const a = arrival(id); onArrive(id, a); trip.classList.remove('go'); trip.classList.add('arrive'); audio.coin(); }
      if (T.trip.t > 3.1) { trip.hidden = true; const id = T.trip.id; T.trip = null; say('到站啦！' + ISLANDS[id].pic + ' ' + ISLANDS[id].zh, 2400); } return; }
    if (busy || T.open || T.cool > 0) return;
    const d = stationDoor(isl.cur); if (me.grounded && Math.hypot(me.x - d[0], me.z - d[1]) < 1.5) T.show();
  };
  return T;
}
