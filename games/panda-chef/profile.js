/* Profile-scoped save of the last finished session. Reads only zhV2.active (the active profile id); writes only the new key zhGameLast.
   It does NOT feed Daily Adventure / mastery: finishing an order is not evidence of knowing every word (see NOTES.md). */
(()=>{const pid=()=>{try{const v=JSON.parse(localStorage.getItem('zhV2')||'null');return(v&&typeof v.active==='string'&&v.active)||'default'}catch(e){return'default'}};
window.addEventListener('panda-chef:complete',e=>{try{const all=JSON.parse(localStorage.getItem('zhGameLast')||'{}');(all[pid()]=all[pid()]||{})['panda-chef']={stars:e.detail.stars,orders:e.detail.orders,date:new Date().toISOString()};localStorage.setItem('zhGameLast',JSON.stringify(all))}catch(x){}});})();
