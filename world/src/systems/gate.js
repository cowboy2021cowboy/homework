/* 字门 (character gates, v8.2): every playground station is locked (🔒) until the child plays one short Chinese round, then it stays open for a few minutes.
   The character comes from TODAY's study route / what he practised today, TOMORROW's route, or a random early character (systems/content.js) - not a fixed word per station.
   Round 1 hear & find: a recorded voice says the character, three big cards. A first answer that was really heard = independent listening evidence (single character -> Forest through the adapter).
   Round 2 say it: the panda says it again with pinyin, meaning and an example word; the child says it. If the browser may listen (see speak.js) 🎤 checks it, otherwise 👍. Nothing is recorded or scored.
   Coins: +3 heard first try, +1 otherwise, +2 / +1 for saying it. A gate never blocks for good. Nothing about the round is stored except the wallet. */
import { pick, pool, info, known } from './content.js';
export const GATES = {
  bowl: { zh: '保龄球', pic: '🎳', x: 16.5, z: -8, r: 3.2 },
  tower: { zh: '积木塔', pic: '🏰', x: 22, z: -16, r: 3.6 },
  cannon: { zh: '大炮', pic: '🎯', x: 10, z: -25, r: 2.6 },
  moon: { zh: '月亮', pic: '🌙', x: 18, z: -22, r: 3.7 },
  banana: { zh: '香蕉', pic: '🍌', x: 28, z: -12, r: 3.6 },
  slide: { zh: '滑梯', pic: '🛝', x: 16.9, z: -4.2, r: 2.6 },
};
export const OPEN_SECONDS = 180;
const TAG = { today: '今天学的字', tomorrow: '明天要学的字', random: '新朋友' };
export function createGate({ audio, play, speak, hooks, $ }) {
  const el = $('gate'), cards = $('gateCards'), title = $('gateTitle'), sub = $('gateSub'), pic = $('gatePic'), tag = $('gateTag');
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random());
  const G = { active: null, cool: {}, token: null, recent: [] };
  const close = () => { speak.stop(); G.active = null; G.token = null; el.hidden = true; };
  G.close = close;
  function emit(t, correct, assisted) { window.dispatchEvent(new CustomEvent('liam-world:attempt', { detail: { eventId: uuid(), gameId: 'liam-world', profileId: hooks.profile, character: t.ch, skill: 'listening', correct, assisted } })); }
  const replay = () => { const t = G.token; if (!t) return; audio.playChar(t.ch).then(ok => { if (ok && G.token === t) t.heard = true; else if (!ok && G.token === t) { t.assisted = true; sub.textContent = '没听到声音？这一题不计成绩'; } }); };
  G.replay = replay;
  function open(id) {
    const g = GATES[id]; if (G.active || !g) return;
    const p = pick(hooks.profile, 1, G.recent), ch = p.chars[0]; if (!ch) return;
    G.recent.push(ch); if (G.recent.length > 8) G.recent.shift();
    G.active = id; el.hidden = false; el.dataset.stage = '1';
    const t = G.token = { id, ch, src: p.src(ch), attempt: 0, heard: false, assisted: false, wrong: new Set(), done: false };
    const others = [...new Set([...pool(hooks.profile)])].filter(c => c !== ch).sort(() => Math.random() - .5);
    while (others.length < 2) others.push(['人', '大', '山', '水', '火', '口'][others.length]);
    const opts = [ch, others[0], others[1]].sort(() => Math.random() - .5);
    title.textContent = '听一听，找一找'; sub.textContent = g.pic + ' ' + g.zh + ' 想玩吗？先找到正确的字'; pic.textContent = '🔊'; tag.textContent = TAG[t.src]; cards.innerHTML = '';
    for (const c of opts) { const b = document.createElement('button'); b.className = 'gcard'; b.textContent = c; b.dataset.ch = c; b.onclick = () => choose(b, c); cards.appendChild(b); }
    setTimeout(replay, 250);
  }
  function choose(btn, c) {
    const t = G.token; if (!t || t.done || btn.classList.contains('dead')) return; t.attempt++;
    if (c === t.ch) {
      const scored = t.attempt === 1 && t.heard && !t.assisted; emit(t, true, !scored); t.done = true; btn.classList.add('ok'); audio.coin(); hooks.touch(); hooks.reward(scored ? 3 : 1);
      setTimeout(stage2, 700);
    } else {
      if (t.attempt === 1 && t.heard && !t.assisted) emit(t, false, false);
      t.assisted = true; t.wrong.add(c); btn.classList.add('dead'); audio.bump(); sub.textContent = '再听一听'; setTimeout(replay, 450);
      if (t.wrong.size >= 2) [...cards.children].forEach(b => { if (b.dataset.ch === t.ch) b.classList.add('hint'); });
    }
  }
  function stage2() {
    const t = G.token; if (!t) return; const d = info(t.ch); el.dataset.stage = '2'; cards.innerHTML = '';
    title.textContent = t.ch + (d ? '  ' + d.py : ''); sub.textContent = '跟熊猫说一说，大声说出来！'; pic.textContent = '🗣️';
    const big = document.createElement('div'); big.className = 'gbig'; big.textContent = t.ch; cards.appendChild(big);
    if (d) { const m = document.createElement('div'); m.className = 'gmean'; m.textContent = d.en + (d.word ? '  ·  ' + d.word[0] + ' ' + d.word[1] : ''); cards.appendChild(m); }
    const note = document.createElement('div'); note.className = 'gnote'; cards.appendChild(note);
    const row = document.createElement('div'); row.className = 'grow';
    const again = document.createElement('button'); again.className = 'gbtn'; again.textContent = '🔊 再听'; again.onclick = () => audio.playChar(t.ch);
    row.append(again);
    let mic = null;
    if (speak.supported) { mic = document.createElement('button'); mic.className = 'gbtn mic'; mic.textContent = '🎤 我来说'; row.append(mic); }
    const ok = document.createElement('button'); ok.className = 'gbtn go'; ok.textContent = '👍 我说啦'; row.append(ok); cards.appendChild(row);
    let busy = false, tries = 0;
    ok.onclick = () => finish(1);
    if (mic) mic.onclick = async () => {
      if (busy) { speak.stop(); return; } busy = true; mic.classList.add('rec'); mic.textContent = '🎧 请说：' + t.ch; note.textContent = '🎧 在听…（不录音、不保存）';
      const r = await speak.listen(t.ch); busy = false; mic.classList.remove('rec'); mic.textContent = '🎤 再说一次'; tries++;
      if (G.token !== t) return;
      if (r.ok) { note.textContent = '✔ 说对啦！'; finish(2); }
      else if (r.err === 'unsupported') { mic.remove(); note.textContent = '这个设备不能听声音，说完请点 👍'; }
      else if (r.err === 'denied') { mic.remove(); note.textContent = '麦克风没打开，说完请点 👍'; }
      else if (r.err === 'silent') note.textContent = '没听到声音，靠近一点再说，或点 👍';
      else note.textContent = (r.heard ? '我听到“' + r.heard.slice(0, 8) + '”。' : '') + '再试一次，或点 👍';
    };
    audio.clip('跟我说').then(() => setTimeout(() => audio.playChar(t.ch), 150));
  }
  function finish(n) {
    const t = G.token; if (!t) return; const id = t.id, ch = t.ch; hooks.reward(n); if (hooks.event) { hooks.event('gate'); hooks.event('say'); } play.unlock(id, OPEN_SECONDS); audio.win(); audio.clip('说得真好'); hooks.toast('✨ ' + GATES[id].zh + ' 开啦！', 2200); hooks.burst(GATES[id]);
    const cand = speak.confirmed ? known(hooks.profile, [ch, ...G.recent]) : [];
    if (cand.length && Math.random() < .6) setTimeout(() => challenge(cand[Math.random() * cand.length | 0]), 1300); else close();
  }
  /* 考考你: a character he already knows, shown with NO sound and NO pinyin. Saying it right on the first try (recognised by the browser) is independent speaking evidence.
     Only successes are recorded; silence, noise and misrecognition never count against him. Wrong -> the panda tells him and he may try again for 1 coin. */
  function challenge(c) {
    if (!G.active) return; const d = info(c); G.token = { id: G.active, ch: c, quiz: true, tries: 0 }; const t = G.token; el.hidden = false; el.dataset.stage = '3'; cards.innerHTML = '';
    title.textContent = '考考你！'; sub.textContent = '不看提示，这个字怎么读？大声说出来'; pic.textContent = '🧐'; tag.textContent = '你学过的字';
    const big = document.createElement('div'); big.className = 'gbig'; big.textContent = c; cards.appendChild(big);
    const note = document.createElement('div'); note.className = 'gnote'; cards.appendChild(note);
    const row = document.createElement('div'); row.className = 'grow'; const mic = document.createElement('button'); mic.className = 'gbtn mic'; mic.textContent = '🎤 我来读';
    const skip = document.createElement('button'); skip.className = 'gbtn x'; skip.textContent = '先不读'; row.append(mic, skip); cards.appendChild(row); skip.onclick = close;
    let busy = false;
    mic.onclick = async () => {
      if (busy) { speak.stop(); return; } busy = true; mic.classList.add('rec'); mic.textContent = '🎧 请读'; note.textContent = '🎧 在听…（不录音、不保存）';
      const r = await speak.listen(c); busy = false; mic.classList.remove('rec'); mic.textContent = '🎤 再读一次'; if (G.token !== t) return;
      if (r.err === 'unsupported' || r.err === 'denied') return close();
      if (r.ok) {
        if (t.tries === 0) { window.dispatchEvent(new CustomEvent('liam-world:speak', { detail: { eventId: uuid(), gameId: 'liam-world', profileId: hooks.profile, character: c, correct: true, assisted: false } })); hooks.reward(3); note.textContent = '✔ 读对啦！' + (d ? d.py : ''); } else { hooks.reward(1); note.textContent = '✔ 这次读对了！'; }
        audio.win(); audio.clip('说得真好'); hooks.touch(); setTimeout(close, 1500);
      } else if (r.heard) { t.tries++; note.textContent = '这个字读 ' + (d ? d.py : '') + '。听一听，再读一次'; audio.playChar(c); if (t.tries >= 3) setTimeout(close, 2200); }
      else note.textContent = '没听到声音，靠近一点再读，或点“先不读”';
    };
  }
  G.test = (id, c) => { G.active = id; challenge(c); };
  $('gateReplay').onclick = replay; $('gateX').onclick = () => { if (G.active) { G.cool[G.active] = 40; close(); } };
  G.update = (dt, me, busy) => {
    for (const k in G.cool) if (G.cool[k] > 0) G.cool[k] -= dt;
    if (G.active || busy) return;
    for (const id in GATES) { const g = GATES[id]; if (play.isOpen(id) || (G.cool[id] > 0)) continue; if (Math.hypot(me.x - g.x, me.z - g.z) < g.r && me.y < 1.2 && me.grounded) { open(id); return; } }
  };
  return G;
}
