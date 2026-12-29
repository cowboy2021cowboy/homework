/* 今天的任务 (v9.4): five things to do on every island, new every day, so there is always a next thing. All five = a stamp on the travel map.
   Also here: 6 things to collect (counted aloud in Chinese), two friends who talk, and the little train that runs round the island. Deeds only: nothing here is scored for the Forest. */
import { HUNTS } from './hunt.js';
import { ARCADE } from '../zones/arcade.js';
import { SHOPS } from '../zones/shops.js';
import { RIDES } from '../zones/rides.js';
import { STATION } from '../zones/learn.js';
import { createAvatar } from '../gfx/avatar.js';
const NUM = '一二三四五六';
export const ITEMS = {
  home: { zh: '苹果', py: 'píng guǒ', e: '🍎', at: [[8, 2], [-4.5, 12], [17, 1], [-8, -7], [9, -8], [6, 12]] },
  park: { zh: '气球', py: 'qì qiú', e: '🎈', at: [[-6, 20], [-20, 16], [-26, -8], [-4, -20], [4, -9], [-18, -4]] },
  shops: { zh: '礼物', py: 'lǐ wù', e: '🎁', at: [[2, 20], [22, -8], [-24, 2], [0, -10], [15, -24], [-20, -20]] },
  candy: { zh: '糖果', py: 'táng guǒ', e: '🍭', at: [[-22, -4], [-10, -10], [0, -22], [22, 2], [6, 22], [-20, 18]] },
  cars: { zh: '轮子', py: 'lún zi', e: '🛞', at: [[-18, 2], [-20, -16], [22, -26], [2, 16], [-4, 26], [20, 20]] },
};
const FUR = { bear: ['#b9793f', '#7a4a28'], fox: ['#f08a3c', '#7a3b1c'], pig: ['#ffb9c6', '#e07f95'], frog: ['#7ac36a', '#3f8a46'], tiger: ['#ffb02e', '#5a3a1a'], cat: ['#b8bccb', '#5b6072'], bunny: ['#fff6f0', '#e8b7bf'], cow: ['#ffffff', '#3a3a44'], duck: ['#ffe066', '#f08a3c'], mouse: ['#c9b8a8', '#8a7768'] };
export const FRIENDS = {
  home: [{ n: '小熊', f: 'bear', x: 6, z: -4, o: 2, h: 'cap', say: [['你好！今天真高兴！', 'nǐ hǎo! jīn tiān zhēn gāo xìng!'], ['我们一起种花吧！', 'wǒ men yì qǐ zhòng huā ba!']] }, { n: '小鸭', f: 'duck', x: -9.5, z: 11, o: 1, h: 'none', say: [['天气真好！', 'tiān qì zhēn hǎo!'], ['你想去哪里玩？', 'nǐ xiǎng qù nǎ lǐ wán?']] }],
  park: [{ n: '小虎', f: 'tiger', x: -4, z: 13, o: 0, h: 'party', say: [['欢迎来游乐场！', 'huān yíng lái yóu lè chǎng!'], ['我最喜欢坐船！', 'wǒ zuì xǐ huan zuò chuán!']] }, { n: '小猪', f: 'pig', x: -19, z: -10, o: 4, h: 'flower', say: [['气球飞得好高啊！', 'qì qiú fēi de hǎo gāo a!'], ['你会跳吗？跳一跳！', 'nǐ huì tiào ma? tiào yi tiào!']] }],
  shops: [{ n: '小猫', f: 'cat', x: 1, z: 13, o: 5, h: 'crown', say: [['你想买什么？', 'nǐ xiǎng mǎi shén me?'], ['这件衣服真漂亮！', 'zhè jiàn yī fu zhēn piào liang!']] }, { n: '小鼠', f: 'mouse', x: -4, z: -14, o: 3, h: 'cap', say: [['我爱看书，你呢？', 'wǒ ài kàn shū, nǐ ne?'], ['谢谢你来看我！', 'xiè xie nǐ lái kàn wǒ!']] }],
  candy: [{ n: '小兔', f: 'bunny', x: -4, z: 14, o: 5, h: 'flower', say: [['糖果甜甜的，真好吃！', 'táng guǒ tián tián de, zhēn hǎo chī!'], ['吃完要刷牙哦！', 'chī wán yào shuā yá o!']] }, { n: '小蛙', f: 'frog', x: -8, z: -4, o: 2, h: 'party', say: [['我们来做饭吧！', 'wǒ men lái zuò fàn ba!'], ['你最爱吃什么？', 'nǐ zuì ài chī shén me?']] }],
  cars: [{ n: '小狐狸', f: 'fox', x: 1, z: 6, o: 1, h: 'cap', say: [['准备好了吗？出发！', 'zhǔn bèi hǎo le ma? chū fā!'], ['开车要慢一点！', 'kāi chē yào màn yì diǎn!']] }, { n: '小牛', f: 'cow', x: -16, z: 6, o: 3, h: 'none', say: [['红灯停，绿灯行！', 'hóng dēng tíng, lǜ dēng xíng!'], ['你的车真快！', 'nǐ de chē zhēn kuài!']] }],
};
const special = { home: { id: 'round', icon: '🔊', zh: '去字亭玩一次听字找字', x: STATION.x, z: STATION.z - 2 }, park: { id: 'gate', icon: '🚪', zh: '打开一扇字门', x: 16.5, z: -8 }, shops: { id: 'shop', icon: '🛍️', zh: '去逛一家商店', x: SHOPS.toys.door[0], z: SHOPS.toys.door[1] }, candy: { id: 'shop', icon: '🍦', zh: '去小吃店看一看', x: SHOPS.food.door[0], z: SHOPS.food.door[1] }, cars: { id: 'drive', icon: '🚗', zh: '开一开小车', x: 27, z: 0 } };
void RIDES;
export function tasksOf(isl) {
  const H = HUNTS[isl], g = Object.values(ARCADE).filter(a => a.island === isl), S = special[isl];
  return [{ id: 'hunt', icon: H.pic, zh: H.zh + '：听字找字', x: H.x, z: H.z }, { id: 'game', icon: '🎮', zh: '去游戏屋玩：' + g.map(a => a.zh).join('、'), x: g[0].door[0], z: g[0].door[1] }, { id: 'items', icon: ITEMS[isl].e, zh: '找到六个' + ITEMS[isl].zh }, { id: 'friends', icon: '💬', zh: '和' + FRIENDS[isl].map(f => f.n).join('、') + '说说话' }, S];
}
export function createTasks({ $, kit, cap, isl, st, audio, fx, say, hooks, map }) {
  const S = { friends: {}, items: {}, trains: {} }, NS = { noShadow: true };
  const today = () => { try { return window.ForestCore.dateStr(); } catch (e) { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); } };
  const D = () => { const t = today(); if (!st.tasks || st.tasks.d !== t) { st.tasks = { d: t, done: {}, found: {}, met: {} }; for (const id in S.items) S.items[id].forEach(q => q.n.setEnabled(true)); } return st.tasks; };
  const list = (k, i) => (D()[k][i] = D()[k][i] || []);
  /* ---- things to build ---- */
  for (const id in ITEMS) cap(id, () => { const I = ITEMS[id]; S.items[id] = I.at.map(([x, z]) => { const n = kit.node('it', null, x, 1.2, z), l = kit.label(I.e, '', 1.25, 1.25, '#fff6d0', '#000', 340); l.parent = n; l.billboardMode = 7; kit.torus(1.5, .1, '#ffd166', n, 0, -1.05, 0, { glow: .9, noShadow: true }); return { n, x, z }; }); });
  for (const id in FRIENDS) cap(id, () => { S.friends[id] = FRIENDS[id].map(f => { const a = createAvatar(kit, { fur: FUR[f.f][0], dark: FUR[f.f][1], outfit: f.o, hat: f.h }); a.noBlob = true; const name = kit.label(f.n, '', 1.8, .6, '#fffbea', '#234b40', 100); name.position.set(f.x, 2.75, f.z); name.billboardMode = 7; const b = kit.label('', '', 4.4, 1.7, '#ffffff', '#234b40', 60); b.position.set(f.x, 4.0, f.z); b.billboardMode = 7; b.setEnabled(false); return { f, a, b, name, i: 0, cool: 0, show: 0, yaw: Math.PI, talked: false }; }); });
  for (const id in ITEMS) if (id !== 'home') cap(id, () => { const c = { park: ['#ff5d73', '#ffd166', '#4ecdc4', '#7b5cff'], shops: ['#7b3fe4', '#ff9f43', '#3bb273', '#ff8fb8'], candy: ['#ff6b9d', '#fff2a8', '#7bdff2', '#b388ff'], cars: ['#e8352e', '#3b82f6', '#ffd166', '#22c55e'] }[id];
    S.trains[id] = c.map((col, i) => { const root = kit.node('train', null, 0, 0, 0); kit.solidPart(root, n => { kit.box(1.5, 1.0, 2.3, col, n, 0, .95, 0); if (!i) { kit.cyl(1.1, 1.1, 1.4, col, n, 0, 1.2, 1.4, 14).rotation.x = Math.PI / 2; kit.cyl(.5, .28, .7, '#2b2b33', n, 0, 2.0, 1.5, 10); kit.box(1.4, 1.1, 1.0, '#fffaf0', n, 0, 1.95, -.4); kit.box(1.7, .16, 1.3, col, n, 0, 2.55, -.4); kit.ball(.35, '#fff6c4', n, 0, 1.2, 2.15, 1, 1, .5, { glow: .9, noShadow: true }); } else { kit.box(1.6, .14, 2.4, '#ffffff', n, 0, 1.5, 0, NS); [-.4, .4].forEach((x, k) => kit.ball(.7, ['#fffaf0', '#f0c090', '#ffb9c6'][(i + k) % 3], n, x, 1.9, (k - .5) * .9)); } for (const x of [-.8, .8]) for (const z of [-.7, .7]) { const w = kit.cyl(.7, .7, .2, '#2b2b33', n, x, .38, z, 12, NS); w.rotation.z = Math.PI / 2; } }); return root; }); });
  /* ---- the task card ---- */
  const btn = document.createElement('button'); btn.id = 'taskBtn'; btn.className = 'pill'; btn.setAttribute('aria-label', '今天的任务'); document.querySelector('header .sp').before(btn);
  const ov = document.createElement('div'); ov.id = 'tasks'; ov.className = 'overlay'; ov.hidden = true; ov.innerHTML = '<div class="box"><h2 id="tkT"></h2><div id="tkL"></div><p id="tkS"></p><button id="tkX" class="gbtn go">好了</button></div>'; document.body.append(ov);
  const has = (i, id) => list('done', i).includes(id), count = i => tasksOf(i).filter(t => has(i, t.id)).length;
  S.count = count; S.stamp = i => count(i) >= 5;
  const prog = (i, id) => id === 'items' ? list('found', i).length + '/6' : id === 'friends' ? list('met', i).length + '/2' : '';
  S.chip = () => { btn.textContent = '📋 ' + count(isl.cur) + '/5'; btn.classList.toggle('full', S.stamp(isl.cur)); };
  function fill() { const i = isl.cur; $('tkT').textContent = '今天的任务 · ' + hooks.name(i); const box = $('tkL'); box.replaceChildren();
    for (const t of tasksOf(i)) { const ok = has(i, t.id), r = document.createElement('button'); r.className = 'tkRow' + (ok ? ' ok' : ''); const a = document.createElement('span'), b = document.createElement('b'), c = document.createElement('i'); a.textContent = t.icon; b.textContent = t.zh; c.textContent = ok ? '✓' : prog(i, t.id) || '去'; r.append(a, b, c); r.disabled = ok;
      r.onclick = () => { let g = t; if (t.id === 'items') { const k = ITEMS[i].at.findIndex((_, n) => !list('found', i).includes(n)); g = { x: ITEMS[i].at[k][0], z: ITEMS[i].at[k][1] }; } if (t.id === 'friends') { const f = FRIENDS[i].find(q => !list('met', i).includes(q.n)); g = f; } if (t.id === 'game') { const a = Object.values(ARCADE).filter(q => q.island === i); const q = a[Math.random() * a.length | 0]; g = { x: q.door[0], z: q.door[1] }; } map.setGoal({ x: g.x, z: g.z, n: t.icon + ' ' + (t.id === 'items' ? ITEMS[i].zh : t.zh.slice(0, 6)) }); close(); say('跟着地图上的红点走！', 2200); }; box.append(r); }
    const all = Object.keys(ITEMS).filter(S.stamp).length; $('tkS').textContent = S.stamp(i) ? '🏅 这个岛完成啦！坐火车去别的岛吧。' : '全部完成，就能得到这个岛的印章 🏅（今天已有 ' + all + ' 个）'; }
  S.open = () => { fill(); ov.hidden = false; audio.pop(); }; const close = () => { ov.hidden = true; }; btn.onclick = S.open; $('tkX').onclick = close; S.modal = () => !ov.hidden;
  S.event = (id, where) => { const i = where || isl.cur; if (!tasksOf(i).some(t => t.id === id) || has(i, id)) return false; list('done', i).push(id); hooks.persist(); S.chip(); const t = tasksOf(i).find(q => q.id === id), n = count(i);
    setTimeout(() => { say(n >= 5 ? '🏅 太厉害了！' + hooks.name(i) + '的任务全部完成！' : '📋 完成任务 ' + n + '/5：' + t.zh.split('：')[0], n >= 5 ? 4200 : 2600); if (n >= 5) { audio.win(); const p = hooks.me(); fx.burst(p.x, 3, p.z, 90, 10); st.stamps = (st.stamps || 0) + 1; hooks.persist(); } }, 1500); return true; };
  S.sync = () => { const i = isl.cur, f = list('found', i); S.items[i].forEach((q, n) => q.n.setEnabled(!f.includes(n))); S.chip(); };
  S.points = i => [...ITEMS[i].at.map(p => ['item', ...p]), ...FRIENDS[i].map(f => ['friend', f.x, f.z]), ...Object.values(ARCADE).filter(a => a.island === i).map(a => ['door', ...a.door]), ['hunt', HUNTS[i].x, HUNTS[i].z], ...(HUNTS[i].big ? [] : [0, 1, 2, 3, 4, 5, 6, 7].map(k => ['hunt' + k, HUNTS[i].x + Math.sin(k * .785) * HUNTS[i].R, HUNTS[i].z + Math.cos(k * .785) * HUNTS[i].R]))];
  function bubble(q, l) { const g = q.b.tex.getContext(), hh = Math.round(512 * 1.7 / 4.4); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, hh); g.strokeStyle = '#ff9f43'; g.lineWidth = 12; g.strokeRect(6, 6, 500, hh - 12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#234b40'; g.font = 'bold ' + Math.min(52, Math.floor(460 / l[0].length)) + 'px system-ui, "PingFang SC", "Noto Sans CJK SC", sans-serif'; g.fillText(l[0], 256, hh * .4); g.fillStyle = '#c2571a'; g.font = Math.min(27, Math.floor(880 / l[1].length)) + 'px system-ui, sans-serif'; g.fillText(l[1], 256, hh * .74); q.b.tex.update(); }
  S.update = (dt, me, busy, T) => {
    const i = isl.cur; D();
    if (!busy) S.items[i].forEach((q, n) => { if (q.n.isEnabled() && Math.hypot(me.x - q.x, me.z - q.z) < 1.6 && me.y < 2) { const f = list('found', i); if (f.includes(n)) return; f.push(n); q.n.setEnabled(false); audio.coin(); fx.burst(q.x, 1.4, q.z, 16, 5); const w = (f.length === 2 ? '两' : NUM[f.length - 1]) + '个'; say(ITEMS[i].e + ' ' + w + ITEMS[i].zh + '！ ' + ITEMS[i].py, 2000); setTimeout(() => audio.clip(w), 260); hooks.persist(); S.chip(); if (f.length >= 6) S.event('items'); } });
    for (const q of S.friends[i]) { q.cool = Math.max(0, q.cool - dt); const dx = me.x - q.f.x, dz = me.z - q.f.z, d = Math.hypot(dx, dz); if (d < 9) q.yaw = Math.atan2(dx, dz); if (q.show > 0 && (q.show -= dt) <= 0) q.b.setEnabled(false);
      if (!busy && d < 3 && q.cool <= 0) { const l = q.f.say[q.i++ % q.f.say.length]; bubble(q, l); q.b.setEnabled(true); q.show = 5; q.cool = 8; audio.clip(l[0]); dispatchEvent(new CustomEvent('liam-world:friend', { detail: { n: q.f.n, line: l[0] } })); const m = list('met', i); if (!m.includes(q.f.n)) { m.push(q.f.n); hooks.persist(); S.chip(); if (m.length >= 2) S.event('friends'); } } }
  };
  S.render = (dt, T) => { const i = isl.cur; for (const q of S.friends[i]) { q.a.update(dt, q.show > 2.6 ? 'wave' : (Math.floor(T / 6) + q.f.o) % 3 === 0 ? 'dance' : 'idle'); q.a.place(q.f.x, 0, q.f.z, q.yaw, 0); }
    S.items[i].forEach((q, n) => { q.n.position.y = 1.25 + Math.sin(T * 2.4 + n) * .16; });
    const tr = S.trains[i]; if (tr) tr.forEach((n, k) => { const a = -(T * .16) + k * .093, R = 33.4; n.position.set(Math.sin(-a) * R, .02, Math.cos(-a) * R); n.rotation.y = -a + Math.PI / 2; }); };
  D(); return S;
}
