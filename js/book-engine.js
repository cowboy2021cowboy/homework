/* Picture Book World (绘本乐园) engine — data-driven reader. Content lives in books/*.json; this file only renders it.
   New localStorage keys (all additive; no existing key is read for writing):
     zhBookEvidence  {schema:1, events:[...]}   reading evidence, kept apart from the Daily Adventure record
     zhBookResume    {schema:1, byProfile:{pid:{bookId:{page,runs,updated}}}}
     zhBookPrefs     {pinyin,english,audio}
   Active profile id is only READ from zhV2.active. */
(function (root) {
  'use strict';
  const SUPPORTED = [1];
  const isRel = u => typeof u === 'string' && u.length > 0 && !/^[a-z][a-z0-9+.-]*:/i.test(u) && u[0] !== '/' && u[0] !== '\\' && !u.split(/[\\/]/).includes('..');
  const nonEmpty = s => typeof s === 'string' && s.trim().length > 0;

  function validateBook(b) {
    const e = [];
    if (!b || typeof b !== 'object') return ['Book is not an object'];
    if (SUPPORTED.indexOf(b.schemaVersion) < 0) return ['Unsupported schemaVersion: ' + b.schemaVersion];
    if (!nonEmpty(b.id)) e.push('Missing book id');
    if (!nonEmpty(b.title)) e.push('Missing title');
    if (b.cover != null && !isRel(b.cover)) e.push('Cover must be a relative path');
    if (!Array.isArray(b.pages) || !b.pages.length) { e.push('Book has no pages'); return e; }
    const ids = new Set();
    b.pages.forEach((p, i) => {
      const w = 'Page ' + (i + 1) + ': ';
      if (!p || typeof p !== 'object') { e.push(w + 'not an object'); return; }
      if (!nonEmpty(p.id)) e.push(w + 'missing id'); else if (ids.has(p.id)) e.push(w + 'duplicate id ' + p.id); else ids.add(p.id);
      if (!nonEmpty(p.text)) e.push(w + 'empty text');
      if (!isRel(p.image)) e.push(w + 'image must be a relative local path');
      if (!nonEmpty(p.alt)) e.push(w + 'missing alt text');
      if (p.segments != null && (!Array.isArray(p.segments) || p.segments.join('') !== p.text)) e.push(w + 'segments must join to the text');
      if (p.words != null && (!Array.isArray(p.words) || !p.words.every(nonEmpty))) e.push(w + 'bad words list');
      const hs = new Set();
      (p.hotspots || []).forEach(h => {
        if (!h || !nonEmpty(h.id) || !nonEmpty(h.word)) e.push(w + 'hotspot needs id and word');
        else if (hs.has(h.id)) e.push(w + 'duplicate hotspot id ' + h.id); else hs.add(h.id);
        if (!h || typeof h.x !== 'number' || typeof h.y !== 'number' || !isFinite(h.x) || !isFinite(h.y) || h.x < 0 || h.x > 1 || h.y < 0 || h.y > 1) e.push(w + 'hotspot coordinates must be numbers in [0,1]');
      });
    });
    if (b.audio != null) { const c = b.audio.clips; if (!c || typeof c !== 'object') e.push('audio.clips must be an object'); else Object.keys(c).forEach(k => { if (!isRel(c[k])) e.push('Audio clip path must be relative: ' + k); }); }
    const acts = b.activities || {};
    Object.keys(acts).forEach(k => {
      if (!ids.has(k)) e.push('Activity refers to unknown page ' + k);
      const a = acts[k];
      if (a.type === 'sentence-builder') {
        if (!Array.isArray(a.tiles) || !Array.isArray(a.answer) || a.tiles.slice().sort().join('|') !== a.answer.slice().sort().join('|')) e.push('Sentence builder tiles must match the answer');
      } else e.push('Unknown activity type on ' + k);
    });
    const qids = new Set();
    (b.quiz || []).forEach((q, i) => {
      const w = 'Quiz ' + (i + 1) + ': ';
      if (!nonEmpty(q.id) || qids.has(q.id)) e.push(w + 'missing or duplicate id'); else qids.add(q.id);
      if (!nonEmpty(q.question)) e.push(w + 'empty question');
      if (!Array.isArray(q.options) || q.options.length < 2 || new Set(q.options).size !== q.options.length) e.push(w + 'options must be unique (at least 2)');
      else if (q.options.filter(o => o === q.answer).length !== 1) e.push(w + 'exactly one option must match the answer');
    });
    return e;
  }
  function validateCatalog(c) {
    const e = [];
    if (!c || SUPPORTED.indexOf(c.schemaVersion) < 0 || !Array.isArray(c.books)) return ['Unsupported or malformed catalog'];
    const ids = new Set();
    c.books.forEach(b => { if (!nonEmpty(b.id) || ids.has(b.id)) e.push('Catalog: bad or duplicate id'); else ids.add(b.id); if (!isRel(b.manifest)) e.push('Catalog: manifest path must be relative'); if (b.cover != null && !isRel(b.cover)) e.push('Catalog: cover path must be relative'); });
    return e;
  }
  /* assessment helpers (pure, tested) */
  function eventId(profile, book, run, item, attempt) { return [profile, book, 'r' + run, item, 'a' + attempt].join('|'); }
  function addEvents(store, evs) { // idempotent by id
    const have = new Set(store.events.map(x => x.id)); let n = 0;
    evs.forEach(ev => { if (!have.has(ev.id)) { store.events.push(ev); have.add(ev.id); n++; } });
    if (store.events.length > 3000) store.events = store.events.slice(-3000);
    return n;
  }
  function summarize(events, profile, book) { // first attempts only; exposure never counts
    const first = events.filter(x => x.profile === profile && x.book === book && x.kind === 'assessment' && x.first);
    return { n: first.length, correct: first.filter(x => x.correct).length };
  }
  function shuffled(a, seed) { a = a.slice(); let s = seed || 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* Read-along scoring. Compares what the speech recogniser heard with the page sentence, character by character
     (punctuation ignored). Returns the overall ratio and, per word, whether it was heard, so the child sees WHICH words to practise. */
  const PUNC_RE = /[\s，。！？：；、“”‘’,.!?:;"'()（）…—-]/g;
  function lcs(a, b) { const m = a.length, n = b.length; if (!m || !n) return 0; let prev = new Array(n + 1).fill(0);
    for (let i = 1; i <= m; i++) { const cur = [0]; for (let j = 1; j <= n; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]); prev = cur; } return prev[n]; }
  function readScore(expected, heard, segments) {
    const e = Array.from(String(expected || '').replace(PUNC_RE, '')), h = Array.from(String(heard || '').replace(PUNC_RE, ''));
    const ratio = e.length ? lcs(e, h) / e.length : 0;
    const hs = h.join(''), words = (segments || []).filter(w => !/^[，。！？：；、“”‘’,.!?:;\s]+$/.test(w)).map(w => {
      const c = Array.from(w); const ok = hs.includes(w) || (c.length >= 3 && lcs(c, h) >= c.length - 1); return { w, ok };
    });
    return { ratio: Math.round(ratio * 100) / 100, words, level: ratio >= 0.85 ? 'great' : ratio >= 0.6 ? 'almost' : 'retry' };
  }

  const spoken = [];
  const sfxLog = [], voiceLog = [];
  const api = { spoken, sfxLog, voiceLog, pickVoice, validateBook, validateCatalog, eventId, addEvents, summarize, isRel, shuffled, readScore };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  /* ------------------------------ UI ------------------------------ */
  const LS = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  const profile = () => { const v = LS.get('zhV2', null); return (v && typeof v.active === 'string' && v.active) || 'default'; };
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  /* Prefer a Mandarin (Mainland China) voice; never pick Cantonese or Taiwan/Hong Kong voices if a better one exists. */
  function pickVoice(vs, saved) {
    const bad = /yue|粤|廣東|广东|HK|Hong Kong|香港|TW|Taiwan|台灣|台湾|zh[-_]HK|zh[-_]TW/i;
    const zh = vs.filter(x => /^zh/i.test(x.lang) || /Mandarin|普通话|中文/i.test(x.name));
    const score = x => (x.name === saved ? -10 : 0) + (/zh[-_]CN/i.test(x.lang) ? 0 : 4) + (bad.test(x.name + ' ' + x.lang) ? 8 : 0) + (/Google/i.test(x.name) ? 0 : 1) + (/普通话|Mandarin|大陆|Mainland/i.test(x.name) ? 0 : 1);
    return zh.sort((a, b) => score(a) - score(b))[0] || null;
  }
  const say = (text) => {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = 0.85;
      const saved = localStorage.getItem('zhLessonVoice'); const vs = speechSynthesis.getVoices();
      const v = pickVoice(vs, saved); if (v) u.voice = v;
      speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  };

  function mount(host, opts) {
    opts = opts || {};
    const base = new URL(opts.catalogUrl || 'books/catalog.json', location.href);
    const prefs = Object.assign({ pinyin: true, english: false, audio: true }, LS.get('zhBookPrefs', {}));
    let S = null; // reader state
    host.className = (host.className + ' bk-root').trim();

    async function getJson(url) { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
    function note(msg) { const n = host.querySelector('[data-live]') || host.appendChild(el('div', 'bk-live')); n.setAttribute('data-live', ''); n.setAttribute('aria-live', 'polite'); n.textContent = msg; }

    async function library() {
      try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
      S = null; host.replaceChildren();
      const h = el('h2', 'bk-h', '绘本乐园 Picture Book World'); host.append(h);
      let cat;
      try { cat = await getJson(base); const er = validateCatalog(cat); if (er.length) throw new Error(er[0]); }
      catch (e) { host.append(el('p', 'bk-err', '书架暂时打不开 / The library could not be loaded.')); return; }
      const list = cat.books.filter(b => b.status === 'published' || opts.preview);
      if (!list.length) host.append(el('p', 'bk-empty', '新的绘本正在制作中，插画完成后会出现在这里。 New books are on the way — they appear here once the artwork is approved.'));
      const pid = profile(); const resume = LS.get('zhBookResume', { byProfile: {} }).byProfile[pid] || {}; let total = 0, nRead = 0;
      const LV = { beginner: '入门', explorer: '进阶' }, ORDER = ['🌟 我会自己读', '🐼 动物故事', '🤝 朋友与分享', '🏡 日常生活', '🚦 安全与交通', '🚀 冒险与想象', '🌿 自然与季节', '🔭 百科小课堂'];
      const groups = {}; list.forEach(b => { (groups[b.group || '📚 更多故事'] = groups[b.group || '📚 更多故事'] || []).push(b); });
      const names = ORDER.filter(n => groups[n]).concat(Object.keys(groups).filter(n => ORDER.indexOf(n) < 0));
      const chips = el('div', 'bk-chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', '绘本分类');
      const sections = []; let filter = 'all';
      const apply = () => { chips.querySelectorAll('button').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.f === filter))); sections.forEach(s => { let any = 0; s.sec.querySelectorAll('.bk-card').forEach(c => { const show = filter === 'all' || filter === s.name || (filter === 'new' && !c.classList.contains('read')); c.hidden = !show; if (show) any++; }); s.sec.hidden = !any; }); };
      const chip = (f, label) => { const b = el('button', 'bk-chip', label); b.type = 'button'; b.dataset.f = f; b.onclick = () => { filter = f; apply(); }; chips.append(b); };
      chip('all', '全部 ' + list.length); chip('new', '🆕 还没读过'); names.forEach(n => chip(n, n + ' ' + groups[n].length));
      const wrap = el('div', 'bk-groups');
      names.forEach(n => {
        const sec = el('section', 'bk-group'); sec.append(el('h3', 'bk-gh', n)); const grid = el('div', 'bk-grid');
        groups[n].forEach(b => {
          const card = el('button', 'bk-card'); card.type = 'button';
          const img = el('img', 'bk-cover'); img.alt = ''; img.src = new URL(b.cover, base).href; img.onerror = () => { img.replaceWith(el('div', 'bk-cover bk-missing', '封面待定')); };
          let pic = img; if (b.coverTitle) { pic = el('div', 'bk-coverwrap'); const ct = el('div', 'bk-covertitle'); ct.append(el('span', 'bk-ct-zh', b.title)); if (b.subtitle) ct.append(el('span', 'bk-ct-en', b.subtitle)); pic.append(img, ct); }
          card.append(pic, el('div', 'bk-title', b.title), el('div', 'bk-meta', (LV[b.level] || b.level) + ' · ' + b.pages + ' 页' + (b.status !== 'published' ? ' · 预览 preview' : '')));
          const r = resume[b.id], reads = readsOf(r, pid, b.id);
          const badge = el('div', 'bk-reads' + (reads ? '' : ' none')); if (reads) badge.append(el('b', '', '读过 ' + reads + ' 遍'), el('span', '', '⭐'.repeat(Math.min(5, reads)))); else badge.append(el('b', '', '还没读过')); card.append(badge); if (reads) card.classList.add('read');
          total += reads; if (reads) nRead++;
          if (r && r.page > 0) card.append(el('div', 'bk-resume', '继续：第 ' + (r.page + 1) + ' 页'));
          card.onclick = () => open(b); grid.append(card);
        });
        sec.append(grid); wrap.append(sec); sections.push({ name: n, sec });
      });
      if (list.length) host.append(el('p', 'bk-sum', total ? '📚 已经读完 ' + nRead + ' 本书，一共 ' + total + ' 遍。加油，每本读 5 遍就能集满 5 颗星！' : '📚 读完一本书，封面上就会记下读了几遍。加油！'));
      if (list.length) host.append(chips);
      host.append(wrap); apply();
      if (opts.onLegacy) { const l = el('button', 'bk-btn', '旧版画本 Legacy books'); l.type = 'button'; l.onclick = opts.onLegacy; host.append(l); }
    }

    /* how many times this child finished a book. `reads` is counted from v9.4 on; older readings are recovered from the finished-story events on this device */
    function readsOf(r, pid, id) {
      const old = new Set(); (LS.get('zhBookEvidence', { events: [] }).events || []).forEach(e => { if (e && e.profile === pid && e.book === id && e.skill === 'story_completion') old.add(e.id); });
      return Math.max(r && r.reads || 0, old.size);
    }
    async function open(entry) {
      let book, mbase;
      try { mbase = new URL(entry.manifest, base); book = await getJson(mbase); const er = validateBook(book); if (er.length) throw new Error(er[0]); }
      catch (e) { host.replaceChildren(el('p', 'bk-err', '这本书暂时打不开 / This book could not be opened.'), Object.assign(el('button', 'bk-btn', '← 书架'), { onclick: library })); return; }
      const pid = profile(), store = LS.get('zhBookResume', { schema: 1, byProfile: {} });
      const rec = ((store.byProfile[pid] = store.byProfile[pid] || {})[book.id] = store.byProfile[pid][book.id] || { page: 0, runs: 1 });
      S = { book, mbase, pid, page: Math.min(rec.page || 0, book.pages.length - 1), run: rec.runs || 1, quiz: null, tries: {}, found: {}, actDone: {}, counted: false, readsBefore: readsOf(rec, pid, book.id) };
      if (S.page > 0) { /* resumed: never auto-speak */ }
      renderPage(false);
    }
    function saveResume(done) {
      const st = LS.get('zhBookResume', { schema: 1, byProfile: {} }); const o = (st.byProfile[S.pid] = st.byProfile[S.pid] || {});
      const was = o[S.book.id]; let reads = readsOf(was, S.pid, S.book.id); if (done && !S.counted) { S.counted = true; reads = (was && was.reads || S.readsBefore || 0) + 1; } S.reads = reads;
      o[S.book.id] = { page: done ? 0 : S.page, runs: S.run, reads, updated: Date.now() }; LS.set('zhBookResume', st);
    }
    function record(item, skill, attemptNo, correct, hint, kind) {
      const st = LS.get('zhBookEvidence', { schema: 1, events: [] });
      const ev = { id: eventId(S.pid, S.book.id, S.run, item, attemptNo), profile: S.pid, book: S.book.id, item, skill, kind: kind || 'assessment', first: attemptNo === 1, correct: !!correct, hint: !!hint, t: Date.now() };
      if (addEvents(st, [ev])) LS.set('zhBookEvidence', st);
    }

    function topbar(title, count) {
      const bar = el('div', 'bk-top');
      const back = el('button', 'bk-btn', '← 书架'); back.type = 'button'; back.onclick = library;
      const aud = el('button', 'bk-btn', prefs.audio ? '🔊' : '🔇'); aud.type = 'button'; aud.setAttribute('aria-pressed', String(prefs.audio)); aud.setAttribute('aria-label', '声音 Sound');
      aud.onclick = () => { prefs.audio = !prefs.audio; LS.set('zhBookPrefs', prefs); aud.textContent = prefs.audio ? '🔊' : '🔇'; aud.setAttribute('aria-pressed', String(prefs.audio)); if (!prefs.audio) { try { speechSynthesis.cancel(); } catch (e) {} } };
      bar.append(back, Object.assign(el('b', 'bk-ttl'), { textContent: title }), el('span', 'bk-cnt', count), aud); return bar;
    }
    let player = null;
    function speak(t) {
      if (!prefs.audio) return; spoken.push(t); if (spoken.length > 80) spoken.shift();
      const clips = (S && S.book.audio && S.book.audio.clips) || {}, src = clips[t];
      const fallback = () => { if (!say(t)) note('这台设备不能朗读，请看文字。 Audio is not available on this device — please read along.'); };
      try { if (player) { player.pause(); player = null; } window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
      if (!src || typeof Audio === 'undefined') return fallback();
      try {
        const a = new Audio(new URL(src, S.mbase).href); player = a; a.onerror = () => { if (player === a) { player = null; fallback(); } };
        const r = a.play(); if (r && r.catch) r.catch(() => { if (player === a) { player = null; fallback(); } });
      } catch (e) { fallback(); }
    }


    /* ---- 跟读 Read with me ---------------------------------------------------------------
       Plays nothing by itself: the child taps, reads the page sentence aloud, and sees which words were heard.
       Audio is never stored or uploaded: recognition runs ONLY on-device (processLocally). Without on-device recognition the child can still read aloud and tick "I read it":
       that is recorded as exposure only and never counts as mastery. A read score is browser-guess evidence, so it is one first-try event, nothing more. */
    /* Sound cues for read-along: a rising "ding" = microphone is open, then a different jingle for each result. Pure WebAudio tones, nothing downloaded. */
    let actx = null;
    function sfx(kind) {
      api.sfxLog.push(kind);
      try {
        const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return 0;
        actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
        const P = { start: [[660, .12, 0], [880, .18, .13]], great: [[523, .12, 0], [659, .12, .12], [784, .12, .24], [1047, .35, .36]], almost: [[523, .14, 0], [659, .24, .15]], retry: [[440, .16, 0], [349, .3, .18]], silent: [[330, .28, 0]] }[kind];
        const t0 = actx.currentTime;
        P.forEach(([f, d, st]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + st); g.gain.linearRampToValueAtTime(.3, t0 + st + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + st + d); o.connect(g); g.connect(actx.destination); o.start(t0 + st); o.stop(t0 + st + d + .05); });
        return Math.max(...P.map(x => x[1] + x[2])) * 1000;
      } catch (e) { return 0; }
    }
    /* Spoken feedback (pre-recorded zh-CN clips in books/_feedback, shared by all books). Resolves when the clip ends (or after 3 s at most). */
    function voice(key, text) {
      return new Promise(res => {
        if (!prefs.audio) return res(); api.voiceLog.push(key);
        let done = false; const fin = () => { if (!done) { done = true; res(); } }; setTimeout(fin, 3000);
        const fb = () => { try { say(text) ; } catch (e) {} fin(); };
        try {
          if (typeof Audio === 'undefined') return fb();
          const a = new Audio(new URL('../_feedback/' + key + '.mp3', S.mbase).href); a.onended = fin; a.onerror = fb;
          const r = a.play(); if (r && r.catch) r.catch(fb);
        } catch (e) { fb(); }
      });
    }
    function readAlong(p) {
      /* On phones/tablets the on-device recogniser check has crashed the whole browser tab (Samsung Internet), so listening is simply not offered there: self-read button instead. */
      const VP = window.VoicePref || { isPhone: () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent), cloudAllowed: () => false };
      const PHONE = VP.isPhone(), CLOUD_OK = VP.cloudAllowed();
      const SR = (PHONE && !CLOUD_OK) ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
      let cloudMode = false;
      const box = el('div', 'bk-read'); box.append(el('div', 'bk-h3', '跟我读 Read with me'));
      const words = el('div', 'bk-rwords'); words.lang = 'zh-CN';
      (p.segments || [p.text]).forEach(w => { if (!/^[，。！？：；、“”,.!?:;\s]+$/.test(w)) words.append(el('span', 'bk-rw', w)); });
      const stars = el('div', 'bk-rstars'); stars.setAttribute('aria-hidden', 'true');
      const msg = el('div', 'bk-rmsg'); msg.setAttribute('aria-live', 'polite');
      const btn = el('button', 'bk-btn bk-go bk-rbtn'); btn.type = 'button'; btn.textContent = '🎤 我来读';
      const LOCAL_NOTE = '声音只在这台设备上识别，不会上传，也不会保存。 Speech is recognised on this device only — never uploaded, never saved.', CLOUD_NOTE = '🌐 家长已开启在线识别：声音由浏览器发给 Google / Apple 来识别，我们不保存。 Online recognition is ON (parent setting): the browser sends the voice to its vendor; this app stores nothing.';
      const fine = el('div', 'bk-rfine', (PHONE && CLOUD_OK) ? CLOUD_NOTE : LOCAL_NOTE);
      let tries = 0, rec = null, timer = null, passed = false, got = false, ready = false;
      /* PRIVACY RULE: the child's voice must stay on the device. Recognition is used ONLY when the browser can prove it runs on-device
         (SpeechRecognition.available({processLocally:true}) and a recogniser that accepts processLocally). Otherwise cloud recognition is never started:
         the page falls back to "read aloud yourself and tap", recorded as exposure only. */
      function selfRead(why) {
        ready = false; btn.disabled = false; btn.textContent = '✅ 我读完了'; btn.onclick = () => { record(p.id + ':read_self', 'read_aloud', 1, true, false, 'exposure'); msg.textContent = '真棒！ Well done!'; btn.disabled = true; };
        msg.textContent = (why || '') + '请自己大声读一遍，读完点按钮。 Read it aloud yourself, then tap.';
      }
      const idle = () => { btn.textContent = tries ? '🎤 再读一次' : '🎤 我来读'; btn.disabled = false; btn.classList.remove('rec'); };
      const LANGS = ['zh-CN'];
      async function prepare() { // runs on the first tap only: the on-device check is a native browser call, so it never runs just by opening a page
        btn.disabled = true; msg.textContent = '检查本机语音… Checking on-device speech…';
        if (SR && PHONE) { cloudMode = true; fine.textContent = CLOUD_NOTE; ready = true; btn.onclick = start; return start(); } // phones: the on-device check is never called
        if (SR && typeof SR.available !== 'function' && CLOUD_OK) { cloudMode = true; fine.textContent = CLOUD_NOTE; ready = true; btn.onclick = start; return start(); }
        if (!SR || typeof SR.available !== 'function') return selfRead('这个浏览器不能在本机听你读（为了保护隐私，不会上传声音）。 This browser cannot listen on-device, so nothing is sent anywhere. ');
        let st; try { st = await SR.available({ langs: LANGS, processLocally: true }); } catch (e) { st = 'unavailable'; }
        if (st === 'available') { ready = true; btn.onclick = start; return start(); }
        if ((st === 'downloadable' || st === 'downloading') && typeof SR.install === 'function') {
          btn.disabled = false; btn.textContent = '⬇ 下载中文离线语音（一次）'; msg.textContent = '要先下载一次中文语音包，之后读书不需要网络，声音不会离开设备。 One-time download of the Chinese speech pack; afterwards it works offline.';
          btn.onclick = async () => { btn.disabled = true; btn.textContent = '下载中…'; let ok = false; try { ok = await SR.install({ langs: LANGS, processLocally: true }); } catch (e) {}
            if (ok) { ready = true; idle(); msg.textContent = '好了！点按钮开始读。 Ready — tap to read.'; btn.onclick = start; } else selfRead('语音包没下载成功。 The speech pack could not be downloaded. '); };
          return;
        }
        if (CLOUD_OK) { cloudMode = true; fine.textContent = CLOUD_NOTE; ready = true; btn.onclick = start; return start(); }
        selfRead('这台设备没有本机中文语音识别（为了保护隐私，不会上传声音）。 No on-device Chinese recogniser here, so nothing is sent anywhere. ');
      }
      function finishTry(heard) {
        const sc = readScore(p.text, heard, p.segments); tries++;
        words.querySelectorAll('.bk-rw').forEach((n, i) => { const w = sc.words[i]; n.classList.toggle('ok', !!(w && w.ok)); n.classList.toggle('miss', !!(w && !w.ok)); });
        const good = sc.level === 'great';
        const lv = good ? 'great' : sc.level === 'almost' ? 'almost' : 'retry', tm = sfx(lv); setTimeout(() => voice(tries >= 3 && !good ? 'done3' : lv, good ? '太棒了！读得真好！' : lv === 'almost' ? '快对了！再读一次。' : tries >= 3 ? '没关系，我们下次再读。' : '再试一次，你可以的！'), tm + 100);
        stars.textContent = good ? '⭐⭐⭐' : sc.level === 'almost' ? '⭐⭐☆' : '⭐☆☆'; stars.className = 'bk-rstars ' + (good ? 'g' : sc.level === 'almost' ? 'a' : 'r');
        if (tries === 1) record(p.id + ':read', 'read_aloud', 1, good, false);
        else if (good && !passed) record(p.id + ':read:retry', 'read_aloud', 2, true, false, 'retry');
        if (good) { passed = true; msg.textContent = '⭐ 读得真好！ Great reading!'; }
        else if (tries >= 3) msg.textContent = '没关系，我们下次再读。绿色的词读对了。 That is OK — we will read it again next time. Green words were heard.';
        else msg.textContent = (sc.level === 'almost' ? '快对了！' : '再试一次。') + '橙色的词再读一读。 ' + (sc.level === 'almost' ? 'Almost!' : 'Try again.') + ' Practise the orange words.';
        idle();
      }
      async function start() {
        if (!ready) return;
        if (rec) { try { rec.abort(); } catch (e) {} rec = null; }
        try { if (player) { player.pause(); player = null; } window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) { // explicit permission step -> a clear message instead of silence
          try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); }
          catch (e) { msg.textContent = (e && e.name === 'NotFoundError') ? '找不到麦克风。 No microphone found.' : '麦克风没有打开。请在浏览器地址栏或设置里允许“麦克风”，然后刷新。 Microphone is blocked: allow it in the browser settings, then reload.'; return; }
        }
        let r; try { r = new SR(); r.lang = 'zh-CN'; if (!cloudMode) r.processLocally = true; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false; } catch (e) { msg.textContent = '不能打开麦克风。 Microphone unavailable.'; return; }
        if (!cloudMode && r.processLocally !== true) { selfRead('这个浏览器不能保证声音留在本机。 '); return; } // the browser ignored the flag: never fall through to cloud recognition
        rec = r; got = false; stars.textContent = ''; stars.className = 'bk-rstars'; btn.textContent = '🔔 等“叮”…'; btn.classList.add('rec'); btn.disabled = true; msg.textContent = '听到“叮”就开始读： ' + p.text;
        r.onresult = ev => {
          const res = ev.results[ev.results.length - 1], alts = [...res].map(a => a.transcript);
          if (!res.isFinal) { msg.textContent = '🎧 ' + alts[0]; return; }
          got = true; const best = alts.map(a => ({ a, r: readScore(p.text, a, p.segments).ratio })).sort((x, y) => y.r - x.r)[0].a; finishTry(best);
        };
        r.onerror = ev => { const k = ev.error; if (k === 'no-speech' || k === 'aborted') return; got = true; idle(); sfx('silent');
          msg.textContent = (k === 'not-allowed' || k === 'service-not-allowed') ? '麦克风没有打开。请允许“麦克风”后刷新。 Allow the microphone, then reload.' : k === 'language-not-supported' ? '本机没有中文语音包。 No on-device Chinese speech pack.' : '没听清，再试一次。 Could not hear you — try again.'; };
        r.onend = () => { clearTimeout(timer); if (rec === r) rec = null; if (!got) { idle(); sfx('silent'); setTimeout(() => voice('silent', '我没听见，靠近一点，再试一次。'), 450); if (/听着|请读|🎧|叮/.test(msg.textContent) || !msg.textContent) msg.textContent = '我没听见。靠近一点，再点一次。 I did not hear you — move closer and tap again.'; } };
        await voice('start', '请读'); // the spoken cue, then the ding, and only then the microphone: none of them can be "heard" as speech
        if (rec !== r) return; const wait = sfx('start');
        setTimeout(() => {
          if (rec !== r) return;
          try { r.start(); btn.textContent = '🎧 请读！'; msg.textContent = '请读： ' + p.text; timer = setTimeout(() => { try { r.stop(); } catch (e) {} }, 10000); } catch (e) { rec = null; idle(); msg.textContent = '不能打开麦克风。 Could not start the microphone.'; }
        }, wait + 150);
      }
      msg.textContent = '点按钮，然后大声读出这句话。 Tap, then read the sentence aloud.'; btn.onclick = prepare;
      box.append(words, stars, msg, btn, fine); return box;
    }

    function renderPage(speakNow) {
      const { book } = S, p = book.pages[S.page]; host.replaceChildren();
      host.append(topbar(book.title, (S.page + 1) + ' / ' + book.pages.length));
      const wrap = el('div', 'bk-stage'); wrap.style.aspectRatio = '4 / 3';
      const img = el('img', 'bk-img'); img.alt = p.alt; img.src = new URL(p.image, S.mbase).href;
      img.onerror = () => { const m = el('div', 'bk-missing', '插画待审核 · Artwork pending'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', p.alt); m.append(el('small', '', p.alt)); img.replaceWith(m); };
      wrap.append(img);
      (p.hotspots || []).forEach(h => {
        const b = el('button', 'bk-hot'); b.type = 'button'; b.style.left = (h.x * 100) + '%'; b.style.top = (h.y * 100) + '%';
        b.setAttribute('data-hot', h.id); b.setAttribute('aria-label', S.found[p.id + h.id] ? h.word : '找一找 Find it');
        if (S.found[p.id + h.id]) labelHot(b, h);
        b.onclick = ev => { ev.stopPropagation(); onHot(p, h, b); }; wrap.append(b);
      });
      wrap.onclick = () => { const t = (p.hotspots || []).filter(h => !S.found[p.id + h.id])[0]; if (t) { S.tries[p.id + t.id] = (S.tries[p.id + t.id] || 0) + 1; note('再找找看 Try again'); } };
      const pv = el('button', 'bk-btn', '◀ 上一页'); pv.type = 'button'; pv.disabled = S.page === 0; pv.onclick = () => go(-1);
      const rp = el('button', 'bk-btn bk-go', '🔊 再听一遍'); rp.type = 'button'; rp.onclick = () => speak(p.text);
      const nx = el('button', 'bk-btn', S.page === book.pages.length - 1 ? '问答 ▶' : '下一页 ▶'); nx.type = 'button'; nx.onclick = () => go(1);
      const side = (txt, label, dis, fn) => { const b = el('button', 'bk-side', txt); b.type = 'button'; b.setAttribute('aria-label', label); b.disabled = dis; b.onclick = fn; return b; };
      const row = el('div', 'bk-stagerow'); // big arrows beside the picture (wide screens) + a button row right under it (all screens)
      row.append(side('‹', '上一页 Previous', S.page === 0, () => go(-1)), wrap, side('›', S.page === book.pages.length - 1 ? '问答 Quiz' : '下一页 Next', false, () => go(1)));
      const picnav = el('div', 'bk-nav bk-picnav'); picnav.append(pv, rp, nx);
      host.append(row, picnav);
      const open = (p.hotspots || []).filter(h => !S.found[p.id + h.id])[0];
      if (open) { const q = el('div', 'bk-find'); q.append(el('span', '', '找一找：'), Object.assign(el('b'), { textContent: open.word })); const sp = el('button', 'bk-btn', '🔊'); sp.type = 'button'; sp.setAttribute('aria-label', '听词 Hear word'); sp.onclick = () => speak(open.word); q.append(sp); host.append(q); }
      const tx = el('div', 'bk-text'); tx.lang = 'zh-CN';
      (p.segments || [p.text]).forEach(w => { if (/^[，。！？：；、“”,.!?:;\s]+$/.test(w)) { tx.append(el('span', 'bk-punc', w)); return; } const s = el('button', 'bk-seg', w); s.type = 'button'; s.onclick = () => speak(w); tx.append(s); });
      host.append(tx);
      const py = el('div', 'bk-py', p.pinyin); py.hidden = !prefs.pinyin; const en = el('div', 'bk-en', p.english); en.hidden = !prefs.english; host.append(py, en);
      const tg = el('div', 'bk-row');
      const bp = el('button', 'bk-btn', '拼音'); bp.type = 'button'; bp.setAttribute('aria-pressed', String(prefs.pinyin)); bp.onclick = () => { prefs.pinyin = !prefs.pinyin; LS.set('zhBookPrefs', prefs); py.hidden = !prefs.pinyin; bp.setAttribute('aria-pressed', String(prefs.pinyin)); };
      const be = el('button', 'bk-btn', 'English'); be.type = 'button'; be.setAttribute('aria-pressed', String(prefs.english)); be.onclick = () => { prefs.english = !prefs.english; LS.set('zhBookPrefs', prefs); en.hidden = !prefs.english; be.setAttribute('aria-pressed', String(prefs.english)); };
      tg.append(bp, be); host.append(tg);
      const act = (book.activities || {})[p.id]; if (act) host.append(builder(p, act));
      host.append(readAlong(p));
      const lv = host.querySelector('.bk-live') || el('div', 'bk-live'); lv.setAttribute('aria-live', 'polite'); lv.setAttribute('data-live', ''); host.append(lv);
      saveResume(false);
      if (!S.seen) S.seen = {}; if (!S.seen[p.id]) { S.seen[p.id] = 1; record(p.id, 'page_view', 1, true, false, 'exposure'); }
      if (speakNow) speak(p.text);
      host.onkeydown = ev => { if (ev.key === 'ArrowRight') go(1); else if (ev.key === 'ArrowLeft') go(-1); };
      host.tabIndex = -1;
    }
    function go(d) {
      if (d > 0 && S.page === S.book.pages.length - 1) return startQuiz();
      S.page = Math.max(0, Math.min(S.book.pages.length - 1, S.page + d)); renderPage(true);
    }
    function labelHot(b, h) { b.classList.add('found'); b.replaceChildren(el('span', 'bk-hw', h.word)); if (h.pinyin) b.append(el('small', 'bk-hp', h.pinyin)); b.setAttribute('aria-label', h.word + (h.english ? ', ' + h.english : '')); }
    function onHot(p, h, b) {
      const key = p.id + h.id; const target = (p.hotspots || []).filter(x => !S.found[p.id + x.id])[0];
      if (!S.found[key]) {
        if (target && target.id === h.id) { const wrong = S.tries[key] || 0; record(p.id + ':' + h.id, 'recognition', 1, wrong === 0, wrong > 1); } // only the asked-for object is evidence; free exploring is not
        S.found[key] = 1;
      }
      labelHot(b, h); speak(h.word); note('找到了！' + h.word + (h.english ? ' · ' + h.english : ''));
      const bar = host.querySelector('.bk-find'); if (bar) { const nxt = (p.hotspots || []).filter(x => !S.found[p.id + x.id])[0]; if (nxt) { bar.querySelector('b').textContent = nxt.word; bar.querySelector('button').onclick = () => speak(nxt.word); } else bar.remove(); }
    }
    function builder(p, a) {
      const box = el('div', 'bk-build'); box.append(el('div', 'bk-h3', '组句子 Build the sentence'));
      const tray = el('div', 'bk-tray'), pool = el('div', 'bk-pool'); let pos = 0, wrong = 0; const placed = [];
      tray.setAttribute('aria-label', '句子 Sentence');
      shuffled(a.tiles.map((t, i) => ({ t, i })), 7 + p.id.length).forEach(o => {
        const b = el('button', 'bk-tile', o.t); b.type = 'button';
        b.onclick = () => {
          if (b.disabled) return;
          if (o.t === a.answer[pos]) { b.disabled = true; pos++; placed.push(o.t); tray.append(el('span', 'bk-placed', o.t)); speak(o.t); if (pos === a.answer.length) { record(p.id + ':build', 'sentence_building', 1, wrong === 0, false); S.actDone[p.id] = 1; note('做到了！' + a.answer.join('')); speak(a.answer.join('')); } }
          else { wrong++; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); note('再想想 Try another word'); }
        }; pool.append(b);
      });
      box.append(tray, pool); return box;
    }

    function startQuiz() {
      const { book } = S; if (!(book.quiz || []).length) return finish();
      S.quiz = { i: 0, correct: 0 }; renderQ();
    }
    function renderQ() {
      const q = S.book.quiz[S.quiz.i]; host.replaceChildren(); host.append(topbar(S.book.title, '问答 ' + (S.quiz.i + 1) + ' / ' + S.book.quiz.length));
      const card = el('div', 'bk-q'); const qt = el('div', 'bk-qt', q.question.replace(/？+$/, '') + '？'); qt.lang = 'zh-CN';
      const sp = el('button', 'bk-btn bk-go', '🔊 听问题'); sp.type = 'button'; sp.onclick = () => speak(q.question);
      card.append(qt, sp); const opts = el('div', 'bk-opts'); let attempts = 0, hinted = false;
      shuffled(q.options, 11 + S.quiz.i * 5).forEach(o => {
        const b = el('button', 'bk-opt', o); b.type = 'button'; b.lang = 'zh-CN';
        b.onclick = () => {
          if (b.disabled) return; attempts++;
          if (o === q.answer) { if (attempts === 1) record(q.id, q.skill || 'reading_comprehension', 1, true, false); else record(q.id + ':retry', q.skill || 'reading_comprehension', 2, true, hinted, 'retry');
            b.classList.add('ok'); b.textContent = '✓ ' + o; if (attempts === 1 && !hinted) S.quiz.correct++; speak(o); note('答对了 Correct'); opts.querySelectorAll('button').forEach(x => x.disabled = true);
            const nx = el('button', 'bk-btn bk-go', S.quiz.i + 1 < S.book.quiz.length ? '下一题 ▶' : '完成 ✓'); nx.type = 'button'; nx.onclick = () => { S.quiz.i++; S.quiz.i < S.book.quiz.length ? renderQ() : finish(); }; card.append(nx); nx.focus();
          } else {
            if (attempts === 1) { record(q.id, q.skill || 'reading_comprehension', 1, false, false); }
            b.disabled = true; b.classList.add('no'); b.textContent = '✗ ' + o; note('再试一次 Try again');
            if (attempts === 2 && !hinted) { hinted = true; const left = [...opts.querySelectorAll('button:not(:disabled)')].find(x => x.textContent !== q.answer && !x.classList.contains('ok')); if (left) { left.disabled = true; left.classList.add('no'); } }
          }
        }; opts.append(b);
      });
      card.append(opts); host.append(card);
      const lv = el('div', 'bk-live'); lv.setAttribute('aria-live', 'polite'); lv.setAttribute('data-live', ''); host.append(lv);
    }
    function finish() {
      record('complete', 'story_completion', 1, true, false, 'exposure'); saveResume(true);
      host.replaceChildren(); host.append(topbar(S.book.title, ''));
      const d = el('div', 'bk-done'); d.append(el('div', 'bk-big', '🎉 读完了！'));
      const total = (S.book.quiz || []).length; d.append(el('p', '', total ? '第一次就答对：' + S.quiz.correct + ' / ' + total : '读完了'));
      d.append(el('p', 'bk-note', '读完故事只是练习，不等于学会。 Finishing a story is practice, not mastery.'));
      const again = el('button', 'bk-btn bk-go', '再读一遍 Read again'); again.type = 'button'; again.onclick = () => { S.run++; S.counted = false; S.readsBefore = S.reads; S.page = 0; S.found = {}; S.seen = {}; S.tries = {}; S.quiz = null; saveResume(false); renderPage(true); };
      const lib = el('button', 'bk-btn', '← 书架'); lib.type = 'button'; lib.onclick = library; d.append(el('p', 'bk-reads', '🎉 这本书你已经读完 ' + S.reads + ' 遍啦！' + '⭐'.repeat(Math.min(5, S.reads))), again, lib); host.append(d);
    }
    library();
    return { library, open, get state() { return S; } };
  }
  api.mount = mount; root.BookEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
