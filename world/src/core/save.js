/* Local, per-child save. Key is separate from the learning data (liam-world-v7:<profile>). Corrupt/odd data falls back to a fresh world. */
export const KEY = 'liam-world-v7:';
export const KINDS = ['wood', 'brick', 'glass', 'roof', 'star'];
export const fresh = () => ({ version: 2, coins: [], blocks: [], pet: -1, pets: [], outfit: 0, hat: 'none', cp: 'spawn', view: 'first', chars: [], quests: [], rounds: 0, best: 0, finished: 0, words: 0, wallet: 0, earned: 0, ownOutfits: [0], ownHats: ['none'], toys: [], food: {}, ownCarColors: [], carColor: '', story: [], tasks: null, stamps: 0 });
const strs = (a, n) => Array.isArray(a) ? [...new Set(a.filter(v => (typeof v === 'string' && v.length < 12) || (Number.isInteger(v) && v >= 0 && v < 12)))].slice(0, n) : [];
const perIsl = o => o && typeof o === 'object' ? Object.fromEntries(['home', 'park', 'shops', 'candy', 'cars'].filter(k => o[k]).map(k => [k, strs(o[k], 12)])) : {};
const num = v => typeof v === 'number' && Number.isFinite(v);
export function sanitize(x) {
  const f = fresh(); if (!x || x.version !== 2) return f;
  return {
    ...f,
    coins: Array.isArray(x.coins) ? x.coins.filter(c => typeof c === 'string' && c.length < 12).slice(0, 200) : [],
    blocks: Array.isArray(x.blocks) ? x.blocks.filter(b => b && KINDS.includes(b.k) && [b.x, b.y, b.z].every(num) && Number.isInteger(b.r)).slice(0, 200) : [],
    pets: Array.isArray(x.pets) ? [...new Set(x.pets.filter(p => [0, 1, 2].includes(p)))] : [],
    pet: [-1, 0, 1, 2].includes(x.pet) ? x.pet : -1,
    outfit: Number.isInteger(x.outfit) ? ((x.outfit % 6) + 6) % 6 : 0,
    hat: ['none', 'crown', 'cap', 'flower', 'party'].includes(x.hat) ? x.hat : 'none',
    view: x.view === 'third' ? 'third' : 'first',
    chars: Array.isArray(x.chars) ? [...new Set(x.chars.filter(c => typeof c === 'string' && c.length === 1 && /[\u4e00-\u9fff]/.test(c)))].slice(0, 120) : [],
    quests: Array.isArray(x.quests) ? [...new Set(x.quests.filter(q => typeof q === 'string' && q.length < 8))].slice(0, 20) : [],
    rounds: num(x.rounds) ? Math.max(0, Math.min(9999, x.rounds | 0)) : 0,
    wallet: num(x.wallet) ? Math.max(0, Math.min(99999, x.wallet | 0)) : 0, earned: num(x.earned) ? Math.max(0, Math.min(999999, x.earned | 0)) : 0,
    ownOutfits: [...new Set([0, ...(Array.isArray(x.ownOutfits) ? x.ownOutfits.filter(i => Number.isInteger(i) && i >= 0 && i < 6) : []), ...(Number.isInteger(x.outfit) ? [((x.outfit % 6) + 6) % 6] : [])])],
    ownHats: [...new Set(['none', ...(Array.isArray(x.ownHats) ? x.ownHats.filter(h => ['crown', 'cap', 'flower', 'party'].includes(h)) : []), ...(['crown', 'cap', 'flower', 'party'].includes(x.hat) ? [x.hat] : [])])],
    toys: Array.isArray(x.toys) ? [...new Set(x.toys.filter(t => typeof t === 'string' && t.length < 12))].slice(0, 20) : [],
    food: x.food && typeof x.food === 'object' ? Object.fromEntries(Object.entries(x.food).filter(([k, v]) => typeof k === 'string' && k.length < 12 && num(v)).slice(0, 12).map(([k, v]) => [k, Math.max(0, Math.min(99, v | 0))])) : {},
    story: Array.isArray(x.story) ? [...new Set(x.story.filter(k => typeof k === 'string' && /^[a-z0-9_]{1,24}$/.test(k)))].slice(0, 80) : [],
    ownCarColors: Array.isArray(x.ownCarColors) ? [...new Set(x.ownCarColors.filter(h => /^#[0-9a-f]{6}$/i.test(h)))].slice(0, 12) : [],
    carColor: /^#[0-9a-f]{6}$/i.test(x.carColor) ? x.carColor : '',
    tasks: x.tasks && /^\d{4}-\d{1,2}-\d{1,2}$/.test(x.tasks.d) ? { d: x.tasks.d, done: perIsl(x.tasks.done), found: perIsl(x.tasks.found), met: perIsl(x.tasks.met) } : null, stamps: num(x.stamps) ? Math.max(0, Math.min(9999, x.stamps | 0)) : 0,
    cp: typeof x.cp === 'string' && x.cp.length < 10 ? x.cp : 'spawn',
    best: num(x.best) ? Math.max(0, Math.min(3, x.best | 0)) : 0, finished: num(x.finished) ? Math.max(0, Math.min(999, x.finished | 0)) : 0, words: num(x.words) ? Math.max(0, x.words | 0) : 0,
  };
}
export function load(storage, profile) { try { return sanitize(JSON.parse(storage.getItem(KEY + profile))); } catch { return fresh(); } }
export function save(storage, profile, st) { try { storage.setItem(KEY + profile, JSON.stringify(st)); return true; } catch { return false; } }
export function activeProfile(storage) { try { const v = JSON.parse(storage.getItem('zhV2') || 'null'); if (v && typeof v.active === 'string' && v.active) return v.active; } catch { } return 'default'; }
export function exposureEvent(word, profile) { return { id: (globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random()), source: 'liam-world', profileId: profile, word, skill: 'exposure', correct: null, assisted: false, observedAt: new Date().toISOString() }; }
