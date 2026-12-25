/* 听字游戏, one per island (v9.4). Walk (or drive) into the start circle: a recorded voice says a character, four things carry characters, reach the right one. 6 rounds.
     home 种花 (sprouts bloom) · park 气球 (balloons float in a circle) · shops 礼物 (gifts hop) · candy 糖果 (sweets bounce around) · cars 赛车门 (gates on the race track, best by car)
   Characters come from the child's own plan (today, tomorrow, a few new ones). Same honest rule as the 字亭: only a FIRST answer that was really HEARD is evidence (listening);
   replays, retries and rounds without sound are assisted and never scored. */
import { pool } from './content.js';
export const HUNTS = {
  home: { zh: '种花', py: 'zhòng huā', pic: '🌷', word: '花', x: -16, z: 13.5, R: 3.7, done: '花都开了！', color: '#ff8fb8' },
  park: { zh: '抓气球', py: 'zhuā qì qiú', pic: '🎈', word: '球', x: -10, z: -3, R: 3.9, spin: .22, done: '气球都抓到了！', color: '#54a0ff' },
  shops: { zh: '拆礼物', py: 'chāi lǐ wù', pic: '🎁', word: '开', x: -15, z: -8, R: 3.9, done: '礼物都拆开了！', color: '#b07cf0' },
  candy: { zh: '接糖果', py: 'jiē táng guǒ', pic: '🍬', word: '吃', x: 11, z: -10, R: 4.1, spin: -.28, done: '糖果都接到了！', color: '#ff6b9d' },
  cars: { zh: '开车找字', py: 'kāi chē zhǎo zì', pic: '🏁', word: '车', x: 6, z: -14, R: 15, big: true, done: '冲过终点啦！', color: '#e8352e' },
};
const N = 6;
export function createHunt(kit, cap, { audio, fx, hooks }) {
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random()), NS = { noShadow: true };
  const S = { active: null, round: 0, token: null, results: [], cool: 0, sets: {} };
  const paint = (t, ch) => { const g = t.pl.tex.getContext(); g.fillStyle = '#fffdf3'; g.fillRect(0, 0, 512, 512); g.strokeStyle = t.col; g.lineWidth = 40; g.strokeRect(20, 20, 472, 472); g.fillStyle = '#234b40'; g.font = 'bold 340px system-ui, "PingFang SC", "Noto Sans CJK SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 256, 276); t.pl.tex.update(); };
  const COL = ['#e5484d', '#3b82f6', '#f59e0b', '#22a35a'];
  for (const id in HUNTS) cap(id, () => {
    const H = HUNTS[id], r0 = H.big ? 3 : H.R + 1.9;
    kit.shade(kit.cyl(r0 * 2, r0 * 2 + .3, .1, H.color, null, H.x, .05, H.z, 40, NS)); kit.shade(kit.cyl(r0 * 2 - .7, r0 * 2 - .7, .12, '#fffaf0', null, H.x, .06, H.z, 40, NS));
    const pole = kit.node('hp', null, H.x, 0, H.z + (H.big ? 3.4 : r0 + .5)); kit.cyl(.14, .14, 3.4, '#8a5a3a', pole, 0, 1.7, 0, 8); const l = kit.label(H.zh, '', 3.2, 1.1, '#fffbea', H.color, H.zh.length > 3 ? 100 : 140); l.parent = pole; l.position.set(0, 3.7, 0); l.billboardMode = 2;
    const ic = kit.label(H.pic, '', 1.2, 1.2, '#fffbea', '#000', 330); ic.parent = pole; ic.position.set(0, 4.95, 0); ic.billboardMode = 2;
    const toks = [0, 1, 2, 3].map(i => { const n = kit.node('ht', null, 0, -60, 0), t = { n, col: COL[i], ch: '', dead: 0, won: 0, x: 0, z: 0 };
      if (id === 'home') { kit.solidPart(n, n => { kit.cyl(1.1, .8, .7, '#c9835a', n, 0, .35, 0, 12); kit.cyl(.14, .14, 1.1, '#4a9a52', n, 0, 1.0, 0, 6); }); t.bloom = kit.node('bl', n, 0, 3.0, 0); kit.solidPart(t.bloom, B => { for (let k = 0; k < 7; k++) kit.ball(.62, COL[i], B, Math.cos(k / 7 * 6.283) * .62, 0, Math.sin(k / 7 * 6.283) * .62, 1, .5, 1); kit.ball(.7, '#ffd166', B, 0, .1, 0, 1, .7, 1); }); }
      if (id === 'park') { kit.solidPart(n, n => { kit.ball(1.9, COL[i], n, 0, 3.55, 0, 1, 1.15, 1, { glow: .25 }); kit.cyl(0, .3, .25, COL[i], n, 0, 2.42, 0, 8); kit.cyl(.03, .03, 2.0, '#ffffff', n, 0, 1.3, 0, 4, NS); }); }
      if (id === 'shops') { kit.box(1.5, 1.1, 1.5, COL[i], n, 0, .55, 0); t.lid = kit.node('lid', n, 0, 1.15, 0); kit.box(1.65, .25, 1.65, COL[i], t.lid, 0, 0, 0); for (const s of [-1, 1]) kit.ball(.5, '#fff3c4', t.lid, s * .28, .28, 0, 1, .6, .5); kit.box(.24, 1.12, 1.52, '#fff3c4', n, 0, .55, 0, NS); }
      if (id === 'candy') { kit.solidPart(n, n => { kit.ball(1.5, COL[i], n, 0, 1.0, 0, 1, 1, 1, { glow: .25 }); for (const s of [-1, 1]) { const w = kit.cyl(1.0, .15, .6, COL[i], n, s * 1.0, 1.0, 0, 8); w.rotation.z = -s * Math.PI / 2; } kit.torus(1.3, .16, '#ffffff', n, 0, 1.0, 0, NS); }); }
      if (id === 'cars') { kit.solidPart(n, n => { for (const s of [-1, 1]) kit.cyl(.35, .35, 4.6, COL[i], n, s * 2.7, 2.3, 0, 10); kit.box(5.8, .7, .5, COL[i], n, 0, 4.6, 0); }); }
      t.pl = kit.label('', '', H.big ? 2.7 : 1.45, H.big ? 2.7 : 1.45, '#fffdf3', '#234b40', 190); t.pl.parent = n; t.pl.position.set(0, { home: 2.2, park: 3.55, shops: 2.35, candy: 2.55, cars: 6.4 }[id], id === 'park' ? -1.12 : 0); t.pl.billboardMode = 7;
      if (id === 'park') t.pl.position.set(0, 2.05, 0);
      t.ring = kit.torus(H.big ? 6 : 2.1, H.big ? .3 : .13, '#ffd166', n, 0, .14, 0, { glow: .9, noShadow: true }); t.ring.setEnabled(false); return t; });
    S.sets[id] = toks;
  });
  const hud = () => { const b = document.getElementById('round'), on = !!S.active; if (on) { b.hidden = false; document.getElementById('rDots').textContent = Array.from({ length: N }, (_, i) => i < S.round ? '●' : '○').join(' '); } else b.hidden = true; };
  const toks = () => S.sets[S.active];
  const place = (t, T) => { const H = HUNTS[S.active], a = t.a + (H.spin || 0) * T; t.x = H.x + Math.sin(a) * H.R; t.z = H.z + Math.cos(a) * H.R; t.n.position.x = t.x; t.n.position.z = t.z; if (H.big) t.n.rotation.y = a; };
  const hide = id => S.sets[id].forEach(t => { t.n.position.y = -60; t.ring.setEnabled(false); });
  S.start = id => { if (S.active) return; S.active = id; S.round = 0; S.results = []; S.used = new Set(); S.T = 0; hooks.toast(HUNTS[id].pic + ' ' + HUNTS[id].zh + '：听一听，找到这个字！', 2600); next(); };
  function next() {
    if (S.round >= N) return finish();
    let P = pool(hooks.profile); if (P.length < 4) P = [...P, ...'大小人山水火日月花'].filter((c, i, a) => a.indexOf(c) === i);
    const freshOnes = P.filter(c => !S.used.has(c)), from = freshOnes.length ? freshOnes : P, target = from[Math.random() * Math.min(from.length, 14) | 0]; S.used.add(target);
    const opts = [target, ...P.filter(c => c !== target).sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5), off = Math.random() * 6.283;
    S.token = { target, attempt: 0, heard: false, assisted: false, done: false, wrong: 0 };
    toks().forEach((t, i) => { t.ch = opts[i]; t.a = off + i / 4 * 6.283; t.dead = 0; t.won = 0; t.n.position.y = 0; t.n.scaling.setAll(1); if (t.bloom) t.bloom.scaling.setAll(.001); if (t.lid) t.lid.position.y = 1.15; t.ring.setEnabled(false); paint(t, opts[i]); place(t, S.T); });
    const me = hooks.me(); S.safe = new Set(toks().filter(t => Math.hypot(me.x - t.x, me.z - t.z) < 2.6));   /* something that lands on the child does not count as an answer until he steps away */
    S.replay(); hud();
  }
  S.replay = () => { const k = S.token; if (!k) return; audio.playChar(k.target).then(ok => { if (S.token !== k) return; if (ok) k.heard = true; else { k.assisted = true; hooks.toast('没听到声音？跟着光圈走', 1800); toks().forEach(t => t.ring.setEnabled(t.ch === k.target)); } }); };
  const emit = (correct, assisted) => window.dispatchEvent(new CustomEvent('liam-world:attempt', { detail: { eventId: uuid(), gameId: 'liam-world', profileId: hooks.profile, character: S.token.target, skill: 'listening', correct, assisted } }));
  function choose(t) {
    const k = S.token; if (!k || k.done || t.dead > 0 || S.safe.has(t)) return; k.attempt++;
    if (t.ch === k.target) { const scored = k.attempt === 1 && k.heard && !k.assisted; emit(true, !scored); k.done = true; S.results.push(scored); t.won = .01; hooks.found(k.target, scored); hooks.reward(scored ? 3 : 1); audio.coin(); fx.burst(t.x, 2, t.z, 30, 7); hooks.toast(scored ? '✔ 对啦！' : '✔ 找到啦', 1100); S.round++; S.wait = 1.35; hud(); }
    else { if (k.attempt === 1 && k.heard && !k.assisted) emit(false, false); k.assisted = true; k.wrong++; t.dead = 1.6; audio.bump(); hooks.toast('再听一听', 1100); S.say = .5; if (k.wrong >= 2) toks().forEach(q => q.ring.setEnabled(q.ch === k.target)); }
  }
  function finish() { const id = S.active, H = HUNTS[id], n = S.results.filter(Boolean).length; hide(id); S.active = null; S.token = null; S.cool = 5; S.left = false; hud(); hooks.reward(n >= 5 ? 5 : 2); audio.win(); fx.burst(H.x, 2.5, H.z, 60, 9); hooks.toast(H.pic + ' ' + H.done + ' 找到 ' + n + ' 个字 ⭐', 3200); audio.clip('太棒了'); hooks.done(id); }
  S.cancel = () => { if (!S.active) return; hide(S.active); S.active = null; S.token = null; S.cool = 3; S.left = false; hud(); };
  S.left = true;
  S.update = (dt, me, busy, driving, cur) => {
    S.cool = Math.max(0, S.cool - dt); const H = HUNTS[S.active || cur], p = driving ? driving.body : me, d = Math.hypot(p.x - H.x, p.z - H.z);
    if (!S.active) { if (d > (H.big ? 4 : H.R + 2.4)) S.left = true; if (!busy && S.cool <= 0 && S.left && d < (H.big ? 2.8 : H.R - .6) && Math.abs(p.y) < .6) S.start(cur); return; }
    if (cur !== S.active || d > H.R + (H.big ? 16 : 9) || busy) return S.cancel();
    S.T += dt; if (S.say > 0 && (S.say -= dt) <= 0) S.replay(); if (S.wait > 0 && (S.wait -= dt) <= 0) return next();
    for (const t of toks()) { t.dead = Math.max(0, t.dead - dt); place(t, S.T); const w = S.T * 3 + t.a * 2;
      t.n.position.y = S.active === 'park' ? Math.sin(w * .6) * .3 : S.active === 'candy' ? Math.abs(Math.sin(w)) * .7 : S.active === 'shops' ? Math.max(0, Math.sin(w)) * .22 : 0;
      if (t.won) { t.won += dt; const u = Math.min(1, t.won / .5); if (t.bloom) t.bloom.scaling.setAll(u); else if (t.lid) t.lid.position.y = 1.15 + u * 1.6; else if (S.active === 'park') t.n.position.y = t.won * 4; else if (S.active === 'candy') t.n.scaling.setAll(Math.max(.01, 1 - u)); }
      else t.n.scaling.setAll(t.dead > 0 ? .7 : 1);
      const near = Math.hypot(p.x - t.x, p.z - t.z); if (near > 2.9) S.safe.delete(t); if (near < (H.big ? (driving ? 2.9 : 2.3) : 1.35) && p.y < 2) choose(t); }
  };
  S.toks = toks; S.info = id => HUNTS[id]; return S;
}
