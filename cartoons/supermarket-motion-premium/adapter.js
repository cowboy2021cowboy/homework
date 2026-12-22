/* Host adapter for the Panda Supermarket premium motion episode. The two questions are about quantity and price (一个/两个, 三元/六元), not single characters,
   and the Forest scores single characters only, so NOTHING is scored here. Only the finished episode is remembered for the profile that watched it
   (zhGameLast, the same key the games use): "watched", never "mastered". Events carrying another profile id are ignored. No audio or personal data is stored. */
(() => {
  const F = window.ForestCore;
  const pid = () => { try { return F ? F.activeProfile(localStorage) : null; } catch (e) { return null; } };
  window.addEventListener('liam-cartoon:complete', e => {
    const d = e.detail || {}, p = pid();
    if (!p || d.profileId !== p || d.episodeId !== 'supermarket-motion-premium') return;
    try { const all = JSON.parse(localStorage.getItem('zhGameLast') || '{}'); (all[p] = all[p] || {})['panda-supermarket-premium'] = { done: true, questions: d.questionsCompleted, date: new Date().toISOString() }; localStorage.setItem('zhGameLast', JSON.stringify(all)); } catch (x) {}
  });
})();
