'use strict';
/* Player for story.js. Pictures: assets/*.webp (our own 3D characters and rooms, see tools/render); voices: audio/*.mp3. Drawing is one canvas, 1280 x 720.
   Tests use: scenes, i (scene), k (line), t (seconds in the line), running, waiting, finished, jump(scene, line). */
const $ = id => document.getElementById(id), cv = $('stage'), g = cv.getContext('2d'), scenes = window.STORY, CL = window.MOTION_CLIPS;
const NAMES = { p: '乐乐', r: '兔兔', b: '熊叔叔', m: '妈妈', n: '' }, HT = { p: 400, r: 420, b: 470, m: 460 }, W = 1280, H = 720;
let i = 0, k = 0, t = 0, clock = 0, running = false, waiting = false, finished = false, started = false, session = '', attempt = 0, answered = 0, cart = [], sparks = [], showEn = false, fade = 0;
const img = {}, need = n => img[n] || (img[n] = Object.assign(new Image(), { src: 'assets/' + n + '.webp' }));
const POSES = { p: ['idle', 'talk1', 'talk2', 'blink', 'point1', 'point2', 'cheer'], r: ['idle', 'talk1', 'talk2', 'blink', 'point1', 'point2', 'cheer'], b: ['idle', 'talk1', 'talk2', 'blink'], m: ['idle', 'talk1', 'talk2', 'blink'] };
for (const a in POSES) { POSES[a].forEach(p => need(a + '-' + p)); if ('pr'.includes(a)) for (let w = 0; w < 8; w++) need(a + '-walk' + w); }
scenes.forEach(s => need('bg-' + s.bg)); ['apple', 'banana', 'milk', 'money', 'cart'].forEach(need);
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, x) => a + (b - a) * x, ready = im => im && im.complete && im.naturalWidth;
const L = () => scenes[i].lines[k], dir = () => L()[5] || {}, spoken = id => (CL[id] || {}).d || 3, dur = () => Math.max(spoken(L()[0]) + 1.2, dir().to ? 3.4 : 0, dir().fly ? dir().fly.n * .9 + 1.4 : 0);
const total = scenes.reduce((a, s) => a + s.lines.reduce((x, l) => x + ((CL[l[0]] || {}).d || 3) + 1.2, 0), 0);
/* ---- voice: recorded clip, device speech as a fallback ---- */
const el = new Audio(); let ac = null, beat = 0, nextBeat = 0;
function tts(s) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = 'zh-CN'; u.rate = .85; speechSynthesis.speak(u); } catch (e) {} }
function speak(id, text) { hush(); const c = CL[id]; if (!c) return tts(text); el.src = c.f; const p = el.play(); if (p && p.catch) p.catch(e => { if (!e || e.name !== 'AbortError') tts(text); }); }
function hush() { try { el.pause(); window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }
function music() { if (!ac || !running || ac.currentTime < nextBeat) return; const v = +$('music').value * .07; nextBeat = ac.currentTime + .42; const N = [262, 330, 392, 440, 392, 330, 294, 330, 262, 330, 392, 523, 440, 392, 330, 294], f = N[beat % 16]; beat++; if (v <= 0) return;
  for (const [fr, vol, d] of beat % 4 === 1 ? [[f, 1, .4], [f / 2, .8, .9]] : [[f, 1, .4]]) { const o = ac.createOscillator(), q = ac.createGain(), n = ac.currentTime; o.type = 'triangle'; o.frequency.value = fr; q.gain.setValueAtTime(0, n); q.gain.linearRampToValueAtTime(v * vol, n + .02); q.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(q).connect(ac.destination); o.start(n); o.stop(n + d + .05); } }
function ding(ok) { if (!ac) return; (ok ? [659, 784, 1047] : [330, 294]).forEach((f, n) => { const o = ac.createOscillator(), q = ac.createGain(), s = ac.currentTime + n * .1; o.frequency.value = f; q.gain.setValueAtTime(.09, s); q.gain.exponentialRampToValueAtTime(.0001, s + .3); o.connect(q).connect(ac.destination); o.start(s); o.stop(s + .32); }); }
/* ---- the story ---- */
function emit(type, d) { window.dispatchEvent(new CustomEvent('liam-cartoon:' + type, { detail: { episodeId: 'supermarket-motion-premium', sessionId: session, profileId: (window.LiamCartoonBridge && LiamCartoonBridge.getProfileId && LiamCartoonBridge.getProfileId()) || null, ...d } })); }
/* where an actor stands at the start of line n */
function posAt(a, n) { let x = scenes[i].at[a]; for (let q = 0; q < n; q++) { const d = scenes[i].lines[q][5]; if (d && d.to && d.to[a] !== undefined) x = d.to[a]; } return x; }
function basket() { cart = (scenes[i].has || []).slice(); for (let q = 0; q < k; q++) { const f = (scenes[i].lines[q][5] || {}).fly; if (f) for (let n = 0; n < f.n; n++) cart.push(f.item); } }
function caption() { const l = L(); $('py').textContent = l[3]; $('en').textContent = l[4]; const p = $('line'); p.replaceChildren(); if (NAMES[l[1]]) p.append(NAMES[l[1]] + '：'); for (const c of l[2]) { const s = document.createElement('span'); s.textContent = c; p.append(s); } }
function say() { caption(); basket(); speak(L()[0], L()[2]); ui(); }
function jump(scene, line) { i = scene; k = line || 0; t = 0; fade = 1; waiting = false; finished = false; $('quiz').hidden = true; say(); }
function start() { started = true; session = Date.now().toString(36); answered = 0; sparks = []; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} running = true; jump(0, 0); }
function step() { // after a line
  if (k < scenes[i].lines.length - 1) { k++; t = 0; return say(); }
  if (scenes[i].q) return ask(); nextScene();
}
function nextScene() { if (i < scenes.length - 1) { running = true; return jump(i + 1, 0); }
  running = false; finished = true; speak('end', '故事讲完了。下次再见！'); $('py').textContent = 'Gùshi jiǎng wán le. Xià cì zàijiàn!'; $('line').textContent = '故事讲完了，下次再见！'; $('en').textContent = 'The end. See you next time!'; emit('complete', { completed: true, questionsCompleted: answered }); ui(); }
function ask() { waiting = true; running = false; attempt = 0; const [id, z, opts, a] = scenes[i].q, box = $('qOpts'); $('qText').textContent = z; box.replaceChildren(); $('quiz').hidden = false; speak(id, z); ui();
  opts.forEach((o, n) => { const b = document.createElement('button'); b.textContent = o; b.onclick = () => { if (!waiting) return; attempt++; const ok = n === a; emit('attempt', { questionId: i, correct: ok, assisted: attempt > 1, attempt, skill: 'wordComprehension', eventId: session + '-' + i + '-' + attempt }); ding(ok);
    if (ok) { waiting = false; answered++; b.className = 'ok'; speak('ok', '你答对了，真棒！'); $('status').textContent = '你答对了，真棒！'; burst(640, 420, 40); setTimeout(() => { $('quiz').hidden = true; nextScene(); }, window.QUICK ? 60 : 1900); } else { b.className = 'no'; b.disabled = true; speak('no', '我们再想一想吧。'); $('status').textContent = '再想一想！'; } }; box.append(b); }); }
function burst(x, y, n) { const C = ['#ff5d73', '#ffd23f', '#4ecdc4', '#7b5cff', '#ffffff']; for (let q = 0; q < n; q++) { const a = Math.random() * 6.28, v = 120 + Math.random() * 320; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, r: 5 + Math.random() * 7, c: C[q % 5], life: 1.6 }); } if (sparks.length > 260) sparks.splice(0, sparks.length - 260); }
/* ---- drawing ---- */
function actor(a) {
  const d = dir(), from = posAt(a, k), to = d.to && d.to[a] !== undefined ? d.to[a] : from, len = 3.1, x = lerp(from, to, to === from ? 0 : clamp(t / len)), walking = to !== from && t < len, talk = L()[1] === a && t < spoken(L()[0]) && !finished && !waiting;
  let pose = 'idle', bob = 0;
  if (walking && 'pr'.includes(a)) { pose = 'walk' + (Math.floor(clock * 10) % 8); bob = Math.abs(Math.sin(clock * 10 * Math.PI / 4)) * 5; }
  else if (walking) bob = Math.abs(Math.sin(clock * 9)) * 7;
  else if ((d.cheer || []).includes(a) || finished) { pose = 'pr'.includes(a) ? 'cheer' : 'talk2'; bob = Math.abs(Math.sin(clock * 6)) * 26; if (!'pr'.includes(a)) bob *= .3; }
  else if (talk) { const m = Math.sin(clock * 13) + Math.sin(clock * 7.3); pose = (d.point && 'pr'.includes(a) ? 'point' : 'talk') + (m > .15 ? 2 : 1); bob = Math.abs(Math.sin(clock * 5)) * 4; }
  else if ((clock + a.charCodeAt(0)) % 3.6 > 3.45) pose = 'blink';
  const im = img[a + '-' + pose]; if (!ready(im)) return; const h = HT[a], w = h * im.naturalWidth / im.naturalHeight, y = a === 'b' && scenes[i].counter ? 640 : a === 'm' || a === 'b' ? 668 : 694, breathe = 1 + Math.sin(clock * 2 + a.charCodeAt(0)) * .006;
  g.fillStyle = '#4a2a1a33'; g.beginPath(); g.ellipse(x, y - 4, 92 - bob, 15, 0, 0, 7); g.fill();
  const flip = a === 'p' && (scenes[i].bg === 'nowhere'); g.save(); g.translate(x, y - bob); if (flip) g.scale(-1, 1); g.scale(1, breathe); g.drawImage(im, -w / 2, -h, w, h); g.restore();
  if (talk && !d.fly) { g.fillStyle = '#ffffffdd'; }
}
const cartX = () => { const d = dir(), from = posAt('p', k), to = d.to && d.to.p !== undefined ? d.to.p : from; return lerp(from, to, to === from ? 0 : clamp(t / 3.1)) + 215; };
function thing(n, x, y, h, r) { const im = img[n]; if (!ready(im)) return; const w = h * im.naturalWidth / im.naturalHeight; g.save(); g.translate(x, y); g.rotate(r || 0); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
const SIZE = { apple: 58, banana: 52, milk: 104 };
function drawCart() { if (!scenes[i].cart) return; const x = cartX(), y = 700; g.fillStyle = '#4a2a1a2e'; g.beginPath(); g.ellipse(x, y - 6, 120, 13, 0, 0, 7); g.fill();
  cart.forEach((c, n) => thing(c, x - 48 + (n % 5) * 30, y - 142 - Math.floor(n / 5) * 26 - (c === 'milk' ? 26 : 0), SIZE[c], (n % 3 - 1) * .25)); thing('cart', x, y - 118, 246); }
function draw() {
  const s = scenes[i], d = dir(), bg = img['bg-' + s.bg], p = t / dur(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ffe9c4'; g.fillRect(0, 0, W, H);
  const z = d.zoom, zz = z ? lerp(1, z[2], ease(t / 1.2) * (1 - ease((t - dur() + .8) / .8))) : 1.0, breath = 1.012 + Math.sin(clock * .25) * .012, sc = zz * breath, cx = z ? lerp(W / 2, z[0], (zz - 1) / (z[2] - 1 || 1)) : W / 2, cy = z ? lerp(H / 2, z[1], (zz - 1) / (z[2] - 1 || 1)) : H / 2;
  const ox = Math.min(0, Math.max(W - W * sc, W / 2 - cx * sc)), oy = Math.min(0, Math.max(H - H * sc, H / 2 - cy * sc)); g.setTransform(sc, 0, 0, sc, ox, oy);
  if (ready(bg)) g.drawImage(bg, 0, 0, W, H);
  const order = Object.keys(s.at); if (order.includes('m')) actor('m'); if (order.includes('b')) actor('b');
  if (s.counter && ready(bg)) { const q = bg.naturalWidth / W; for (const [x, y, w, h] of [[455, 428, 712, 222], [955, 300, 138, 132]]) g.drawImage(bg, x * q, y * q, w * q, h * q, x, y, w, h); }
  if (order.includes('r')) actor('r'); if (order.includes('p')) actor('p'); drawCart();
  if (d.list && t > .2 && !waiting) { const n = t / spoken(L()[0]), X = 640; g.fillStyle = '#fffdf5'; g.strokeStyle = '#e8b04a'; g.lineWidth = 6; g.beginPath(); g.roundRect(X - 150, 60, 330, 150, 24); g.fill(); g.stroke(); g.fillStyle = '#4b1a25'; g.font = 'bold 38px system-ui,"PingFang SC","Noto Sans CJK SC",sans-serif'; g.textAlign = 'center';
    [['apple', 2, 0], ['banana', 3, .33], ['milk', 1, .66]].forEach(([c, m, at], q) => { if (n < at) return; const f = ease((n - at) * 6); thing(c, X - 85 + q * 100, 112, SIZE[c] * (c === 'milk' ? .8 : 1.15) * f); g.fillText('×' + m, X - 85 + q * 100, 192); }); }
  if (d.fly) { const f = d.fly; for (let n = 0; n < f.n; n++) { const u = (t - .8 - n * .9) / .8; if (u <= 0) continue; if (u >= 1) { if (cart.length < (s.has || []).length + priorItems() + n + 1) { cart.push(f.item); burst(cartX(), 560, 8); } continue; } const e = ease(u); thing(f.item, lerp(f.from[0] + n * 34, cartX(), e), lerp(f.from[1], 545, e) - Math.sin(u * 3.14) * 130, SIZE[f.item] * 1.25, u * 3); } }
  if (d.give) { const e = ease((t - .5) / 1.2); if (t < 3) thing('money', lerp(410, 700, e), lerp(470, 400, e) - Math.sin(e * 3.14) * 60, 100, -.1); }
  if (d.party && running && Math.random() < .25) burst(200 + Math.random() * 880, 120, 6);
  g.setTransform(1, 0, 0, 1, 0, 0); for (const q of sparks) { g.globalAlpha = clamp(q.life); g.fillStyle = q.c; g.fillRect(q.x, q.y, q.r, q.r * .7); } g.globalAlpha = 1;
  if (started && k === 0 && t < 2.2 && !finished) { const a = t < 1.6 ? 1 : 1 - (t - 1.6) / .6; g.globalAlpha = clamp(a); g.fillStyle = '#4b1a25e6'; g.beginPath(); g.roundRect(400, 40, 480, 92, 30); g.fill(); g.fillStyle = '#ffd166'; g.font = 'bold 44px system-ui,"PingFang SC","Noto Sans CJK SC",sans-serif'; g.textAlign = 'center'; g.fillText((i + 1) + '  ' + s.title, 640, 101); g.globalAlpha = 1; }
  if (fade > 0) { g.fillStyle = 'rgba(75,26,37,' + fade + ')'; g.fillRect(0, 0, W, H); }
}
const priorItems = () => scenes[i].lines.slice(0, k).reduce((a, l) => a + ((l[5] || {}).fly || { n: 0 }).n, 0);
function ui() { $('play').textContent = finished ? '↻ 再看一遍' : running ? '⏸ 暂停' : started ? '▶ 继续' : '▶ 开始'; $('play').disabled = waiting; $('big').hidden = started && !finished; $('big').querySelector('span').textContent = finished ? '再看一遍' : '开始看';
  [...$('chaps').children].forEach((b, n) => { b.className = started && n === i ? 'on' : n < i || finished ? 'done' : ''; }); }
let last = 0; function tick(now) { const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; advance(dt); draw(); requestAnimationFrame(tick); }
function advance(dt) { clock += dt; fade = Math.max(0, fade - dt * 2.2); sparks = sparks.filter(q => { q.life -= dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.life > 0; }); if (!running) return; music(); t += dt;
  const sp = [...$('line').querySelectorAll('span')], n = Math.floor(t / spoken(L()[0]) * sp.length); sp.forEach((e, q) => { e.className = q === n ? 'now' : ''; });
  const before = scenes.slice(0, i).reduce((a, s) => a + s.lines.reduce((x, l) => x + spoken(l[0]) + 1.2, 0), 0) + scenes[i].lines.slice(0, k).reduce((x, l) => x + spoken(l[0]) + 1.2, 0); $('progress').value = Math.min(1, (before + t) / total); if (t >= (window.QUICK ? .12 : dur())) step(); }
$('play').onclick = $('big').onclick = () => { if (waiting) return; if (!started || finished) return start(); running = !running; if (running) { if (el.src && el.currentTime < el.duration) { const p = el.play(); p && p.catch && p.catch(() => {}); } } else hush(); ui(); };
$('again').onclick = () => { if (!started) return start(); if (waiting) return speak(scenes[i].q[0], scenes[i].q[1]); if (finished) return; t = 0; running = true; say(); };
const go = n => { if (!started) return start(); running = true; const f = scenes.flatMap((s, a) => s.lines.map((_, b) => [a, b])), p = f.findIndex(x => x[0] === i && x[1] === k), q = f[Math.max(0, Math.min(f.length - 1, p + n))]; jump(q[0], q[1]); };
$('prev').onclick = () => go(-1); $('next').onclick = () => { if (waiting) { waiting = false; $('quiz').hidden = true; return nextScene(); } if (started && !finished) { t = 0; step(); } else go(0); };
$('enBtn').onclick = () => { showEn = !showEn; $('en').hidden = !showEn; $('enBtn').setAttribute('aria-pressed', showEn); };
scenes.forEach((s, n) => { const b = document.createElement('button'); b.textContent = n + 1; b.title = s.title; b.setAttribute('aria-label', '第' + (n + 1) + '集 ' + s.title); b.onclick = () => { if (!started) start(); running = true; jump(n, 0); }; $('chaps').append(b); });
document.addEventListener('visibilitychange', () => { if (document.hidden && running) $('play').onclick(); });
ui(); requestAnimationFrame(tick);
