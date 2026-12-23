/* Host adapter for Hanzi Treasure Island. NOTHING is scored in the Forest: hard mode asks sentence-comprehension questions (not single characters), and in easy mode
   the written clue on screen can contain the very character being asked, so an answer is never independent evidence. Only a finished island is remembered for the profile
   that played it (zhGameLast, the same key the games use): "finished", never "mastered". Events carrying another profile id are ignored. No audio or personal data is stored. */
(() => {
  const F = window.ForestCore;
  const pid = () => { try { return F ? F.activeProfile(localStorage) : null; } catch (e) { return null; } };
  window.addEventListener('hanzi-treasure:complete', e => {
    const d = e.detail || {}, p = pid();
    if (!p || d.profileId !== p || d.gameId !== 'hanzi-treasure') return;
    try { const all = JSON.parse(localStorage.getItem('zhGameLast') || '{}'); (all[p] = all[p] || {})['hanzi-treasure'] = { done: true, tasks: d.tasksCompleted, gems: d.gems || 0, date: new Date().toISOString() }; localStorage.setItem('zhGameLast', JSON.stringify(all)); } catch (x) {}
  });
})();
