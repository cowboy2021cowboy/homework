/* Spoken guidance for the 熊猫乐园 (v9.8): the panda reads out toasts, new tasks, coin rewards and where to go next, and friends can be answered.
   Output only (device voice or the recorded clips we already have). Listening for the child's reply goes through the existing speak module, which keeps the parent-switch rule;
   this file never touches the microphone, records, stores or uploads anything. Nothing here is scored or pays coins. */
const NUM = '零一二三四五六七八九十';
export function createVoice({ audio, busy }) {
  const V = { on: true, count: 0, idle: 0, lastAuto: -1e9 }, seen = new Map(); let last = -1e9;
  const zhOnly = t => String(t || '').replace(/[^\u4e00-\u9fff，。！？、]/g, '').replace(/^[，。！？、]+/, '');
  /* speak a Chinese phrase unless something else is talking, the same line was said recently, or sound is off */
  V.say = (text, o = {}) => {
    if (!V.on || !audio.on || (busy && busy())) return false;
    const zh = zhOnly(text); if (zh.replace(/[，。！？、]/g, '').length < 2) return false;
    const key = o.key || zh, now = performance.now();
    if (now - (seen.get(key) || -1e9) < (o.gap ?? 15000)) return false;
    if (!o.force && now - last < 2200) return false;
    seen.set(key, now); last = now; V.count++; audio.clip(zh); return true;
  };
  V.toast = t => { if (/^\s*\+/.test(t)) return false; return V.say(t, { gap: 12000 }); };
  V.coins = n => n > 0 && n < 10 ? V.say('得到' + (n === 2 ? '两' : NUM[n]) + '个金币！', { key: 'coin', gap: 2500, force: true }) : false;
  /* direction of a point relative to where the child is looking (yaw 0 = +z, +x = right) */
  V.where = (me, yaw, g) => {
    const dx = g.x - me.x, dz = g.z - me.z, d = Math.hypot(dx, dz), fx = Math.sin(yaw), fz = Math.cos(yaw);
    const dot = (fx * dx + fz * dz) / (d || 1), cr = fx * dz - fz * dx;
    const dir = dot > .7 ? '前面' : dot < -.7 ? '后面' : cr < 0 ? '右边' : '左边';
    return { dir, far: d < 8 ? '很近' : d < 24 ? '不太远' : '有点远', d };
  };
  V.guideText = (gi, me, yaw) => {
    if (!gi) return '今天想玩什么？去看看地图吧！';
    if (gi.d < 4) return '到啦！就是这里！';
    const w = V.where(me, yaw, gi); return '去' + gi.n.replace(/[^\u4e00-\u9fff]/g, '') + '。在你的' + w.dir + '，' + w.far + '。';
  };
  return V;
}
/* a short answer to give a friend, chosen from what the friend said */
export function replyFor(line) {
  const q = /[？?]/.test(line);
  if (/你好|欢迎/.test(line)) return '你好！';
  if (q) return '好啊！';
  if (/谢谢/.test(line)) return '不客气！';
  return '我也喜欢！';
}
