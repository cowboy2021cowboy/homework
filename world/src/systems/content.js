/* What the child should meet in the world (v8.2): characters from TODAY's study route and what he practised today, TOMORROW's reviews and new characters, plus a few RANDOM ones.
   Read-only: the Forest is never written from here except through the existing adapter (a heard first-try answer). Tomorrow is computed on a copy, never saved. */
export function charUrl(c) {
  const k = (window.KART_CLIPS || {})[c], w = (window.WORLD_CLIPS || {})[c];
  return w ? 'audio/' + w.replace(/^audio\//, '') : k ? '../games/hanzi-kart/' + k : 'chars/' + c.codePointAt(0).toString(16) + '.mp3';
}
const isHan = c => typeof c === 'string' && c.length === 1 && /[\u4e00-\u9fff]/.test(c);
export function info(c) { const d = window.LDATA && window.LDATA.chars && window.LDATA.chars[c]; return d ? { py: d.p, en: d.en, word: d.w && d.w[0] ? d.w[0] : null } : null; }
const flat = () => (window.LDATA && window.LDATA.order ? window.LDATA.order.flat() : []);
export function plan(profile) {
  const F = window.ForestCore, out = { today: [], tomorrow: [], random: [] };
  try {
    if (F) {
      const st = F.load(localStorage), P = F.profile(st, profile), today = F.dateStr(), order = flat();
      const copy = JSON.parse(JSON.stringify(P));
      const r = F.route(copy, today, order);                       /* a copy: nothing is saved */
      out.today = r.chars.map(x => x.c);
      for (const c of Object.keys(P.trees)) if (Object.values(P.trees[c].skills).some(s => (s.days || []).includes(today))) out.today.push(c);
      /* tomorrow = what falls due by tomorrow + the next fresh characters after today's route (never saved) */
      const have = new Set(out.today), due = F.dueChars(copy, F.addDays(today, 1)).filter(c => !have.has(c));
      const fresh = order.filter(c => !P.trees[c] && !have.has(c) && !due.includes(c)).slice(0, F.clampGoal(P.goal));
      out.tomorrow = [...due, ...fresh];
    }
  } catch (e) {}
  const all = flat(), pool = all.slice(0, 240);                    /* random: from the first levels (HSK 1-2) */
  for (let i = 0; i < 12 && pool.length; i++) out.random.push(pool[Math.random() * pool.length | 0]);
  for (const k in out) out[k] = [...new Set(out[k].filter(isHan))];
  return out;
}
/* pick n distinct characters: ~45% today, ~30% tomorrow, ~25% random; falls back when a group is empty */
export function pick(profile, n = 1, avoid = []) {
  const p = plan(profile), got = [], bad = new Set(avoid);
  const take = grp => { const a = p[grp].filter(c => !bad.has(c) && !got.includes(c)); return a.length ? a[Math.random() * a.length | 0] : null; };
  for (let i = 0; i < n; i++) { const r = Math.random(); const order = r < .45 ? ['today', 'tomorrow', 'random'] : r < .75 ? ['tomorrow', 'today', 'random'] : ['random', 'today', 'tomorrow']; let c = null; for (const g of order) { c = take(g); if (c) break; } if (c) got.push(c); }
  return { chars: got, plan: p, src: c => p.today.includes(c) ? 'today' : p.tomorrow.includes(c) ? 'tomorrow' : 'random' };
}
/* characters he already knows (answered right at least once in any skill) and that we can show/teach: for the no-demo reading challenge */
export function known(profile, avoid = []) {
  const F = window.ForestCore, out = [];
  try { const P = F.profile(F.load(localStorage), profile); for (const c of Object.keys(P.trees)) { if (!isHan(c) || avoid.includes(c) || !info(c)) continue; if (Object.values(P.trees[c].skills).some(s => s.ok > 0)) out.push(c); } } catch (e) {}
  return out;
}
export function pool(profile) { const p = plan(profile); return [...new Set([...p.today, ...p.tomorrow, ...p.random])]; }
