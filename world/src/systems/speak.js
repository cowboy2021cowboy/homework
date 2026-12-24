/* Say-it-aloud check (v8.2). The browser's SpeechRecognition listens for ONE character. This app never records, stores or uploads audio.
   Same privacy rule as the other games: phones/tablets only use it when a parent has switched ON "online recognition" in the parent zone (the browser vendor then hears the voice);
   on a computer it uses the on-device model when the browser proves one is installed. Otherwise there is no microphone and the child taps 👍. Tone-insensitive: a 5-year-old's 'qiu' counts for 球. */
const deTone = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v').replace(/[\s·']/g, '').toLowerCase();
export function createSpeak() {
  const VP = window.VoicePref || { isPhone: () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent), cloudAllowed: () => false };
  const PHONE = VP.isPhone(), CLOUD = VP.cloudAllowed(), SRC = (PHONE && !CLOUD) ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
  let mode = null, rec = null;
  const S = { supported: !!SRC, get mode() { return mode; }, get confirmed() { return !!SRC && (mode !== null || CLOUD); } };   /* confirmed: we know listening will work without probing the browser */
  const pinyinOf = c => { const d = window.LDATA && window.LDATA.chars && window.LDATA.chars[c]; return d ? deTone(d.p) : null; };
  S.matches = (target, text) => { const tp = pinyinOf(target); for (const ch of (text || '')) { if (ch === target) return true; if (tp && /[\u4e00-\u9fff]/.test(ch) && pinyinOf(ch) === tp) return true; } return false; };
  async function ready() {
    if (mode) return true; if (!SRC) return false;
    if (PHONE) { mode = 'cloud'; return true; }
    if (typeof SRC.available === 'function') { let st; try { st = await SRC.available({ langs: ['zh-CN'], processLocally: true }); } catch (e) { st = 'unavailable'; } if (st === 'available') { mode = 'local'; return true; } }
    if (CLOUD) { mode = 'cloud'; return true; }
    return false;
  }
  S.stop = () => { try { rec && rec.abort(); } catch (e) { } rec = null; };
  /* resolves { ok, heard, err } ; err: 'unsupported' | 'denied' | 'silent' | 'fail' */
  S.listen = async target => {
    if (!(await ready())) return { ok: false, heard: '', err: 'unsupported' };
    return new Promise(res => {
      let r, done = false, heard = '', err = '';
      const fin = () => { if (done) return; done = true; clearTimeout(tm); rec = null; res({ ok: S.matches(target, heard), heard, err: heard ? '' : err || 'silent' }); };
      try { r = rec = new SRC(); r.lang = 'zh-CN'; if (mode === 'local') { r.processLocally = true; if (r.processLocally !== true) { rec = null; return res({ ok: false, heard: '', err: 'unsupported' }); } } r.interimResults = false; r.maxAlternatives = 5; r.continuous = false; } catch (e) { rec = null; return res({ ok: false, heard: '', err: 'fail' }); }
      r.onresult = e => { heard = [...e.results[0]].map(a => a.transcript).join(' '); };
      r.onerror = e => { err = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'no-speech' ? 'silent' : 'fail'; };
      r.onend = fin; const tm = setTimeout(() => { try { r.stop(); } catch (e) { } setTimeout(fin, 600); }, 7000);
      try { r.start(); } catch (e) { err = 'fail'; fin(); }
    });
  };
  return S;
}
