/* Host adapter for Hanzi Kart. Only a FIRST, UNASSISTED answer in listening mode is independent evidence: it goes to the Forest of the ACTIVE profile
   as skill 'listening' (existing skill; no schema change), deduplicated by event id. Learning mode, hints and retries are assisted and never scored;
   recognition-mode answers are practice only. Finishing a race earns stars (a reward), never mastery. Also stores the last result per profile in zhGameLast. No audio or personal data is stored. */
(() => {
  const F = window.ForestCore;
  const pid = () => { try { return F ? F.activeProfile(localStorage) : 'default'; } catch (e) { return 'default'; } };
  window.addEventListener('hanzi-kart:attempt', e => {
    const d = e.detail || {};
    if (!F || d.skill !== 'listening' || d.assisted !== false || typeof d.eventId !== 'string' || typeof d.character !== 'string') return;
    try { const st = F.load(localStorage); F.record(F.profile(st, pid()), { id: 'hk-' + d.eventId, c: d.character, skill: 'listening', result: d.correct ? 'correct' : 'incorrect' }, F.dateStr()); F.save(localStorage, st); } catch (x) {}
  });
  window.addEventListener('hanzi-kart:complete', e => {
    try { const all = JSON.parse(localStorage.getItem('zhGameLast') || '{}'), p = pid(); (all[p] = all[p] || {})['hanzi-kart'] = { stars: e.detail.stars, rounds: e.detail.rounds, date: new Date().toISOString() }; localStorage.setItem('zhGameLast', JSON.stringify(all)); } catch (x) {}
  });
})();
