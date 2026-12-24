/* Learning inside the game.
   1. 听字找字 (hear & find) at the 字亭: a recorded voice says a character, four character plaques stand around the pad, walk to the right one.
      Only a FIRST answer that the child really HEARD is evidence (listening skill, single character, goes to the Forest through the adapter); retries / replays / no-sound rounds are assisted and never scored.
   2. 任务 (quests): short Chinese sentences with pinyin for things the child does anyway (find a pet, drive, jump, build, collect, finish a stage): word-level, never scored.
   3. 字墙: every character found on the first try is pinned to the wall inside the house. */
import { STATION } from '../zones/learn.js';
import { pool as planPool } from './content.js';
export const QUESTS = [
  { id: 'pet', zh: '找到小猫', py: 'zhǎo dào xiǎo māo', icon: '🐱', done: c => c.cat },
  { id: 'car', zh: '开一辆车', py: 'kāi yí liàng chē', icon: '🚗', done: c => c.drove },
  { id: 'jump', zh: '跳一跳', py: 'tiào yi tiào', icon: '🦘', done: c => c.bounced },
  { id: 'build', zh: '盖一个家', py: 'gài yí gè jiā', icon: '🧱', done: c => c.blocks >= 5 },
  { id: 'coin', zh: '收集十个金币', py: 'shōu jí shí gè jīn bì', icon: '⭐', done: c => c.coins >= 10 },
  { id: 'stage', zh: '过一关', py: 'guò yì guān', icon: '🚩', done: c => c.best >= 2 },
];
const ROUNDS = 5;
export function createLearn(kit, audio, st, fx, hooks) {
  const clips = window.KART_CLIPS || {}, POOL = Object.keys(clips).filter(c => c.length === 1 && /[\u4e00-\u9fff]/.test(c) && !'没关系再听一次太棒了加速比赛完成'.includes(c));
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random());
  const L = { active: false, round: 0, results: [], flags: { drove: false, bounced: false }, token: null };
  /* four plaques on stands */
  const toks = [0, 1, 2, 3].map(i => {
    const n = kit.node('tok', null, 0, -50, 0), pil = kit.cyl(.5, .7, 1.1, '#c9a37a', n, 0, .55, 0, 10), pl = kit.label('', '', 1.5, 1.5, '#fffdf3', '#234b40', 190); pl.parent = n; pl.position.set(0, 1.9, 0); pl.billboardMode = 7;
    const ring = kit.torus(1.9, .1, '#7ac36a', n, 0, .1, 0, { glow: .8, noShadow: true }); ring.setEnabled(false); void pil;
    return { n, pl, ring, ch: '', x: 0, z: 0, dead: 0, shake: 0 };
  });
  const paint = (t, ch, bg = '#fffdf3') => { const g = t.pl.tex.getContext(); g.fillStyle = bg; g.fillRect(0, 0, 512, 512); g.fillStyle = '#234b40'; g.font = 'bold 340px system-ui, "PingFang SC", "Noto Sans CJK SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 256, 270); t.pl.tex.update(); };
  const hide = () => { for (const t of toks) { t.n.position.y = -50; t.ring.setEnabled(false); } };
  const clipOf = c => clips[c] ? '../games/hanzi-kart/' + clips[c] : null;
  L.say = zh => audio.clip(zh); L.toks = toks;
  function nextRound() {
    if (L.round >= ROUNDS) return finish();
    const POOLX = (() => { const p = planPool(hooks.profile); return p.length >= 4 ? p : POOL; })();
    const unseen = POOLX.filter(c => !st.chars.includes(c)), pickFrom = unseen.length >= 4 && Math.random() < .75 ? unseen : POOLX, target = pickFrom[Math.random() * pickFrom.length | 0];
    const others = POOLX.filter(c => c !== target).sort(() => Math.random() - .5).slice(0, 3), opts = [target, ...others].sort(() => Math.random() - .5);
    L.token = { target, attempt: 0, heard: false, assisted: false, done: false, wrong: new Set() };
    opts.forEach((c, i) => { const t = toks[i], a = i / 4 * 6.283 + .785; t.ch = c; t.x = STATION.x + Math.sin(a) * 3.2; t.z = STATION.z + Math.cos(a) * 3.2; t.n.position.set(t.x, 0, t.z); t.dead = 0; t.shake = 0; t.ring.setEnabled(false); paint(t, c); });
    L.replay();
    hooks.hud();
  }
  L.replay = () => { const t = L.token; if (!t) return; audio.playChar(t.target).then(ok => { if (ok && L.token === t) t.heard = true; else if (!ok && L.token === t) { t.assisted = true; hooks.toast('没听到声音？这一题不计成绩'); toks.forEach(k => { if (k.ch === t.target) k.ring.setEnabled(true); }); } }); };
  function emit(correct, assisted) { const t = L.token; window.dispatchEvent(new CustomEvent('liam-world:attempt', { detail: { eventId: uuid(), gameId: 'liam-world', profileId: hooks.profile, character: t.target, skill: 'listening', correct, assisted } })); }
  function choose(tk) {
    const t = L.token; if (!t || t.done || tk.dead > 0) return; t.attempt++;
    if (tk.ch === t.target) {
      const scored = t.attempt === 1 && t.heard && !t.assisted; emit(true, !scored); t.done = true; L.results.push(scored);
      if (scored && !st.chars.includes(t.target)) { st.chars.push(t.target); hooks.wall(); }
      hooks.reward(scored ? 3 : 1); audio.coin(); fx.burst(tk.x, 1.6, tk.z, 26, 6); hooks.toast(scored ? '✔ 对啦！' : '✔ 找到啦', 1200); hooks.touch(); L.round++;
      setTimeout(() => { if (L.active) nextRound(); }, 1100);
    } else {
      if (t.attempt === 1 && t.heard && !t.assisted) emit(false, false);   /* a heard, independent first answer that was wrong: honest evidence */
      t.assisted = true; t.wrong.add(tk.ch); tk.dead = 1.4; tk.shake = .5; audio.bump(); hooks.toast('再听一听', 1100);
      setTimeout(() => L.replay(), 500);
      if (t.wrong.size >= 2) toks.forEach(k => { if (k.ch === t.target) k.ring.setEnabled(true); });
    }
    hooks.hud();
  }
  function finish() {
    const n = L.results.filter(Boolean).length; L.active = false; L.token = null; hide(); st.rounds++; hooks.touch();
    window.dispatchEvent(new CustomEvent('liam-world:complete', { detail: { gameId: 'liam-world', profileId: hooks.profile, found: n, rounds: ROUNDS, chars: st.chars.length, quests: st.quests.length } }));
    hooks.reward(n >= 4 ? 5 : 2); audio.win(); fx.burst(STATION.x, 2.5, STATION.z, 50, 8); hooks.toast('太棒了！找到 ' + n + ' 个字 ⭐', 3200); L.say('太棒了'); hooks.hud(); hooks.persist();
  }
  L.start = () => { if (L.active) return; L.active = true; L.round = 0; L.results = []; hooks.toast('听一听，找一找！', 1800); nextRound(); };
  L.cancel = () => { if (!L.active) return; L.active = false; L.token = null; hide(); hooks.hud(); };
  L.update = (dt, me, busy) => {
    const d = Math.hypot(me.x - STATION.x, me.z - STATION.z);
    if (!L.active) { if (!busy && d < STATION.r - .6 && me.grounded && Math.abs(me.y) < .5 && !L.cool) { L.start(); } if (d > STATION.r + 1.5) L.cool = false; return; }
    if (d > STATION.r + 5 || busy) { L.cancel(); L.cool = true; return; }
    for (const t of toks) { if (t.dead > 0) t.dead -= dt; t.shake = Math.max(0, t.shake - dt); t.n.position.x = t.x + Math.sin(performance.now() / 30) * t.shake * .25; t.pl.scaling.setAll(t.dead > 0 ? .7 : 1); if (t.ring.isEnabled()) t.ring.rotation.y += dt * 2; if (Math.hypot(me.x - t.x, me.z - t.z) < 1.35 && me.y < 1.3) choose(t); }
  };
  /* quests */
  L.current = () => QUESTS.find(q => !st.quests.includes(q.id)) || null;
  L.check = ctx => { const q = L.current(); if (!q || !q.done(ctx)) return null; st.quests.push(q.id); hooks.touch(); return q; };
  return L;
}
