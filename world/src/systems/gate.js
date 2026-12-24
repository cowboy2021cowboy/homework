/* 字门 (character gates, v8.1): every playground station is locked until the child plays a short Chinese round, then it stays open for a few minutes.
   Round 1 hear & find: a recorded voice says the station's character, three big cards, tap the right one (first answer that was really heard = independent listening evidence, single character -> Forest via the adapter).
   Round 2 repeat after the panda: the panda says it, the child says it out loud and taps 👍. NO microphone, nothing recorded, nothing scored.
   A gate never blocks for good: wrong answers replay the sound, two wrong answers light up the right card, and it always opens at the end. Nothing here is stored. */
export const GATES = {
  bowl: { ch: '球', py: 'qiú', pic: '⚽', zh: '保龄球', x: 16.5, z: -8, r: 3.2 },
  tower: { ch: '塔', py: 'tǎ', pic: '🏰', zh: '积木塔', x: 22, z: -16, r: 3.6 },
  cannon: { ch: '炮', py: 'pào', pic: '🎯', zh: '大炮', x: 10, z: -25, r: 2.6 },
  moon: { ch: '月', py: 'yuè', pic: '🌙', zh: '月亮', x: 18, z: -22, r: 3.7 },
  banana: { ch: '蕉', py: 'jiāo', pic: '🍌', zh: '香蕉', x: 28, z: -12, r: 3.6 },
  slide: { ch: '滑', py: 'huá', pic: '🛝', zh: '滑梯', x: 16.9, z: -4.2, r: 2.6 },
};
export const OPEN_SECONDS = 180;
export function createGate({ audio, play, hooks, $ }) {
  const el = $('gate'), cards = $('gateCards'), title = $('gateTitle'), sub = $('gateSub'), pic = $('gatePic');
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random());
  const G = { active: null, cool: {}, token: null };
  const clipChars = () => Object.keys(window.KART_CLIPS || {}).filter(c => c.length === 1 && /[\u4e00-\u9fff]/.test(c) && !'没关系再听一次太棒了加速比赛完成'.includes(c));
  const close = () => { G.active = null; G.token = null; el.hidden = true; };
  G.close = close;
  function emit(t, correct, assisted) { window.dispatchEvent(new CustomEvent('liam-world:attempt', { detail: { eventId: uuid(), gameId: 'liam-world', profileId: hooks.profile, character: t.ch, skill: 'listening', correct, assisted } })); }
  const replay = () => { const t = G.token; if (!t) return; audio.play(window.WORLD_CLIPS && window.WORLD_CLIPS[t.ch] ? 'audio/' + window.WORLD_CLIPS[t.ch].replace(/^audio\//, '') : null).then(ok => { if (ok && G.token === t) t.heard = true; else if (!ok && G.token === t) { t.assisted = true; sub.textContent = '没听到声音？这一题不计成绩'; } }); };
  G.replay = replay;
  function open(id) {
    const g = GATES[id]; if (G.active || !g) return;
    G.active = id; el.hidden = false; el.dataset.stage = '1';
    const t = G.token = { id, ch: g.ch, attempt: 0, heard: false, assisted: false, wrong: new Set(), done: false };
    const pool = [...new Set([...Object.values(GATES).map(x => x.ch), ...clipChars()])].filter(c => c !== g.ch).sort(() => Math.random() - .5).slice(0, 2);
    const opts = [g.ch, ...pool].sort(() => Math.random() - .5);
    title.textContent = '听一听，找一找'; sub.textContent = g.zh + ' 想玩吗？先找到正确的字'; pic.textContent = '🔊'; cards.innerHTML = '';
    for (const c of opts) { const b = document.createElement('button'); b.className = 'gcard'; b.textContent = c; b.dataset.ch = c; b.onclick = () => choose(b, c); cards.appendChild(b); }
    setTimeout(replay, 250);
  }
  function choose(btn, c) {
    const t = G.token; if (!t || t.done || btn.classList.contains('dead')) return; t.attempt++;
    if (c === t.ch) {
      const scored = t.attempt === 1 && t.heard && !t.assisted; emit(t, true, !scored); t.done = true; btn.classList.add('ok'); audio.coin(); hooks.touch();
      setTimeout(() => stage2(scored), 700);
    } else {
      if (t.attempt === 1 && t.heard && !t.assisted) emit(t, false, false);
      t.assisted = true; t.wrong.add(c); btn.classList.add('dead'); audio.bump(); sub.textContent = '再听一听'; setTimeout(replay, 450);
      if (t.wrong.size >= 2) [...cards.children].forEach(b => { if (b.dataset.ch === t.ch) b.classList.add('hint'); });
    }
  }
  function stage2(scored) {
    const t = G.token; if (!t) return; const g = GATES[t.id]; el.dataset.stage = '2'; cards.innerHTML = '';
    title.textContent = g.ch + '  ' + g.py; sub.textContent = '跟熊猫说一说，大声说出来！'; pic.textContent = g.pic;
    const big = document.createElement('div'); big.className = 'gbig'; big.textContent = g.ch; cards.appendChild(big);
    const row = document.createElement('div'); row.className = 'grow';
    const again = document.createElement('button'); again.className = 'gbtn'; again.textContent = '🔊 再听'; again.onclick = () => audio.clip(g.ch);
    const ok = document.createElement('button'); ok.className = 'gbtn go'; ok.textContent = '👍 我说啦'; ok.onclick = () => finish(scored);
    row.append(again, ok); cards.appendChild(row);
    setTimeout(() => audio.clip('跟我说').then(() => setTimeout(() => audio.clip(g.ch), 200)), 150);
  }
  function finish() { const t = G.token; if (!t) return; const id = t.id; close(); play.unlock(id, OPEN_SECONDS); audio.win(); audio.clip('说得真好'); hooks.toast('✨ ' + GATES[id].zh + ' 开啦！', 2200); hooks.burst(GATES[id]); }
  $('gateReplay').onclick = replay; $('gateX').onclick = () => { if (G.active) { G.cool[G.active] = 40; close(); } };
  G.update = (dt, me, busy) => {
    for (const k in G.cool) if (G.cool[k] > 0) G.cool[k] -= dt;
    if (G.active || busy) return;
    for (const id in GATES) { const g = GATES[id]; if (play.isOpen(id) || (G.cool[id] > 0)) continue; if (Math.hypot(me.x - g.x, me.z - g.z) < g.r && me.y < 1.2 && me.grounded) { open(id); return; } }
  };
  return G;
}
