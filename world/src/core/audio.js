/* Tiny WebAudio sound set (no files). Starts on the first touch (iPad/Safari rule). */
export function createAudio() {
  let ctx = null, on = true;
  const get = () => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { } return ctx; };
  const tone = (f, d = .12, type = 'sine', vol = .12, at = 0, f2 = null) => { if (!on) return; const c = get(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .02); };
  const A = {
    unlock: get, get on() { return on; }, set on(v) { on = v; if (!v) { try { speechSynthesis.cancel(); } catch { } } },
    jump: () => tone(380, .16, 'sine', .12, 0, 720), land: () => tone(140, .08, 'sine', .1, 0, 90), coin: () => { tone(988, .09, 'square', .06); tone(1319, .18, 'square', .06, .08); },
    boing: () => tone(200, .4, 'sine', .15, 0, 620), bump: () => tone(110, .12, 'sawtooth', .08, 0, 70), place: () => tone(220, .1, 'triangle', .14, 0, 160), remove: () => tone(300, .1, 'triangle', .1, 0, 120),
    check: () => [523, 659, 784].forEach((f, i) => tone(f, .16, 'triangle', .1, i * .09)), win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, .22, 'triangle', .12, i * .12)), honk: () => { tone(330, .28, 'square', .07); tone(415, .28, 'square', .07); },
    pet: () => [660, 880, 1100].forEach((f, i) => tone(f, .12, 'sine', .1, i * .07)), pop: () => tone(520, .08, 'sine', .1, 0, 900),
    /* play a recorded clip; resolves true only if the sound really started (used to decide whether a listening answer counts) */
    play(url) { if (!on || !url) return Promise.resolve(false); try { const el = (A._el = A._el || new Audio()); el.pause(); el.src = url; el.currentTime = 0; const p = el.play(); return p && p.then ? p.then(() => true).catch(() => false) : Promise.resolve(true); } catch { return Promise.resolve(false); } },
    playChar(c) { const w = (window.WORLD_CLIPS || {})[c], k = (window.KART_CLIPS || {})[c]; return A.play(w ? 'audio/' + w.replace(/^audio\//, '') : k ? '../games/hanzi-kart/' + k : 'chars/' + c.codePointAt(0).toString(16) + '.mp3'); },
    clip(text) { const m = (window.WORLD_CLIPS || {})[text]; if (m) return A.play(m); const k = (window.KART_CLIPS || {})[text]; return k ? A.play('../games/hanzi-kart/' + k) : A.say(text); },
    hasZhVoice() { try { return speechSynthesis.getVoices().some(v => /^zh/i.test(v.lang)); } catch { return false; } },
    say(text) { if (!on) return Promise.resolve(false); try { if (!('speechSynthesis' in window)) return Promise.resolve(false); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = .8; const v = speechSynthesis.getVoices().find(v => /^zh[-_]CN/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^zh/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); return Promise.resolve(!!v); } catch { return Promise.resolve(false); } },
  };
  return A;
}
