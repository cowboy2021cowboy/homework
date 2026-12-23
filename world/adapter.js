/* Host adapter for Liam's World learning corner. Only a FIRST answer that the child really heard (assisted=false) is independent evidence: single character, skill 'listening',
   recorded in the Forest of the ACTIVE profile, deduplicated by event id. Replays, retries and rounds without sound are assisted and never scored. Quests (sentences/words) and
   the sign words are exposure only. The last result per profile goes to zhGameLast (same key the other games use). No audio or personal data is stored. Events with another profile id are ignored. */
(() => {
  const F = window.ForestCore;
  const pid = () => { try { return F ? F.activeProfile(localStorage) : 'default'; } catch (e) { return 'default'; } };
  window.addEventListener('liam-world:attempt', e => {
    const d = e.detail || {};
    if (!F || d.gameId !== 'liam-world' || d.profileId !== pid() || d.skill !== 'listening' || d.assisted !== false || typeof d.eventId !== 'string' || typeof d.character !== 'string' || d.character.length !== 1) return;
    try { const st = F.load(localStorage); F.record(F.profile(st, pid()), { id: 'lw-' + d.eventId, c: d.character, skill: 'listening', result: d.correct ? 'correct' : 'incorrect' }, F.dateStr()); F.save(localStorage, st); } catch (x) {}
  });
  window.addEventListener('liam-world:complete', e => {
    const d = e.detail || {}; if (d.gameId !== 'liam-world' || d.profileId !== pid()) return;
    try { const all = JSON.parse(localStorage.getItem('zhGameLast') || '{}'), p = pid(); (all[p] = all[p] || {})['liam-world'] = { found: d.found | 0, rounds: d.rounds | 0, chars: d.chars | 0, quests: d.quests | 0, date: new Date().toISOString() }; localStorage.setItem('zhGameLast', JSON.stringify(all)); } catch (x) {}
  });
})();
