/* Host adapter for the Panda Supermarket cartoon. The questions test WORD meaning / quantity / manners (苹果, 西瓜, 再见, 三), not single characters, and the
   Forest scores single characters only, so NOTHING is scored here and no word is split into characters. Only the completed episode is remembered
   for the profile that watched it (zhGameLast, same key the games use): "watched", never "mastered". Events with another profile id are ignored. No audio or personal data is stored. */
(() => {
  const F = window.ForestCore;
  const pid = () => { try { return F ? F.activeProfile(localStorage) : null; } catch (e) { return null; } };
  window.addEventListener('liam-cartoon:complete', e => {
    const d = e.detail || {}, p = pid();
    if (!p || d.profileId !== p || d.episodeId !== 'panda-supermarket-01' || typeof d.id !== 'string') return;
    try { const all = JSON.parse(localStorage.getItem('zhGameLast') || '{}'); (all[p] = all[p] || {})['panda-supermarket-01'] = { done: true, questions: d.questionsCompleted, date: new Date().toISOString() }; localStorage.setItem('zhGameLast', JSON.stringify(all)); } catch (x) {}
  });
})();
