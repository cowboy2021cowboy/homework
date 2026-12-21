/* Host adapter. Only touch answers given with no hint on the first try (assessmentEligible) count as independent listening evidence
   and go to the Forest of the ACTIVE profile (existing skill 'listening'; no schema change). Speech recognition is never scored; finishing earns no mastery.
   Writes: zhForest (via ForestCore, deduplicated by event id) and zhGameLast['voice-dragon'] (stars only). No audio is stored. */
(() => {
  const F = window.ForestCore;
  const pid = () => { try { return F ? F.activeProfile(localStorage) : 'default'; } catch (e) { return 'default'; } };
  window.addEventListener('voice-dragon:attempt', e => {
    const d = e.detail || {};
    if (!F || d.assessmentEligible !== true || d.source !== 'touch' || typeof d.eventId !== 'string' || typeof d.character !== 'string') return;
    try { const st = F.load(localStorage); F.record(F.profile(st, pid()), { id: 'vd-' + d.eventId, c: d.character, skill: 'listening', result: d.correct ? 'correct' : 'incorrect' }, F.dateStr()); F.save(localStorage, st); } catch (x) {}
  });
  window.addEventListener('voice-dragon:complete', e => {
    try { const all = JSON.parse(localStorage.getItem('zhGameLast') || '{}'), p = pid(); (all[p] = all[p] || {})['voice-dragon'] = { stars: e.detail.stars, rounds: e.detail.rounds, date: new Date().toISOString() }; localStorage.setItem('zhGameLast', JSON.stringify(all)); } catch (x) {}
  });
})();
