const F = require('../js/forest-core.js'); let pass = 0, fail = 0;
const ok = (n, c) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const P = () => F.emptyProfile(), id = (() => { let i = 0; return () => 'e' + (++i); })();
const rec = (p, c, sk, r, day) => F.record(p, { id: id(), c, skill: sk, result: r }, day);
// validation + dedupe
let p = P(); ok('rejects bad skill', !rec(p, '山', 'singing', 'correct', '2026-01-01').applied);
{ const q = P(); ok('speaking is a real skill: a correct reading counts and grows the tree', rec(q, '水', 'speaking', 'correct', '2026-01-01').applied && q.trees['水'].skills.speaking.ok === 1 && q.trees['水'].skills.speaking.days.includes('2026-01-01')); const st = { v: 1, byProfile: { x: JSON.parse(JSON.stringify(q)) } }; const mem = {}; const ls = { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } }; F.save(ls, st); ok('speaking survives save and load', F.load(ls).byProfile.x.trees['水'].skills.speaking.ok === 1); }
ok('rejects bad result', !F.record(p, { id: 'x', c: '山', skill: 'recognition', result: 'maybe' }, '2026-01-01').applied);
ok('rejects missing id', !F.record(p, { c: '山', skill: 'recognition', result: 'correct' }, '2026-01-01').applied);
let r1 = F.record(p, { id: 'same', c: '山', skill: 'recognition', result: 'correct' }, '2026-01-01'); let r2 = F.record(p, { id: 'same', c: '山', skill: 'recognition', result: 'correct' }, '2026-01-01');
ok('first applies', r1.applied && r1.stars === 1); ok('duplicate id ignored (no double score)', !r2.applied && p.stars === 1 && p.trees['山'].skills.recognition.n === 1);
// independent correct grows; hinted/incorrect never lower
p = P(); rec(p, '山', 'recognition', 'correct', '2026-01-01'); ok('stage 1 after correct', p.trees['山'].skills.recognition.stage === 1 && p.trees['山'].skills.recognition.due === '2026-01-02');
rec(p, '山', 'recognition', 'incorrect', '2026-01-02'); ok('wrong answer does not lower stage', p.trees['山'].skills.recognition.stage === 1);
rec(p, '山', 'recognition', 'hinted', '2026-01-02'); ok('hinted does not raise stage or give stars', p.trees['山'].skills.recognition.stage === 1 && p.stars === 1);
ok('wrong brings it back tomorrow', p.trees['山'].skills.recognition.due === '2026-01-03');
// guided tracing never counts as independent
p = P(); rec(p, '水', 'handwriting', 'hinted', '2026-01-01'); ok('guided trace: no stars, seed stage', p.stars === 0 && F.treeStage(p.trees['水']).stage === 0 && p.trees['水'].skills.handwriting.due === '2026-01-02');
// tree stages
p = P(); rec(p, '木', 'recognition', 'correct', '2026-01-01'); ok('sprout after 1 correct day', F.treeStage(p.trees['木']).stage === 1);
rec(p, '木', 'recognition', 'correct', '2026-01-02'); ok('small tree after 2 days', F.treeStage(p.trees['木']).stage === 2);
rec(p, '木', 'recognition', 'correct', '2026-01-04'); ok('3 days within a week is not a big tree yet', F.treeStage(p.trees['木']).stage === 2);
rec(p, '木', 'recognition', 'correct', '2026-01-09'); ok('big tree: 3+ days and ≥7 days after first', F.treeStage(p.trees['木']).stage === 3);
rec(p, '木', 'recognition', 'correct', '2026-01-09'); ok('same day twice counts one day', p.trees['木'].skills.recognition.days.filter(d => d === '2026-01-09').length === 1);
// star cap
p = P(); for (let i = 0; i < 25; i++) rec(p, 'c' + i, 'recognition', 'correct', '2026-02-01'); ok('stars capped at ' + F.STAR_CAP + '/day', p.stars === F.STAR_CAP && F.summary(p, '2026-02-01').starsLeft === 0);
rec(p, 'z', 'recognition', 'correct', '2026-02-02'); ok('cap resets next day', p.stars === F.STAR_CAP + 1);
// route
const ORDER = ['人', '大', '小', '山', '水', '火', '木', '日', '月', '口', '手', '田', '目', '耳', '心'];
p = P(); let rt = F.route(p, '2026-03-01', ORDER); ok('fresh profile: 5 new characters in order', rt.chars.length === 5 && rt.chars.map(x => x.c).join('') === '人大小山水' && rt.chars.every(x => x.kind === 'new'));
rec(p, '人', 'recognition', 'correct', '2026-03-01'); ok('route stays fixed for the day', F.route(p, '2026-03-01', ORDER).chars.map(x => x.c).join('') === '人大小山水');
ok('quiz event marks route char done', p.route.done.join('') === '人');
rec(p, '大', 'recognition', 'incorrect', '2026-03-01'); ok('any finished recognition marks done (even after a mistake)', p.route.done.indexOf('大') >= 0);
rt = F.route(p, '2026-03-02', ORDER); ok('next day: due reviews first, then new', rt.chars[0].kind === 'due' && rt.chars.filter(x => x.kind !== 'due').length === 5 && rt.chars.some(x => x.c === '山'));
ok('no character is both due and new', new Set(rt.chars.map(x => x.c)).size === rt.chars.length);
p = P(); for (let i = 0; i < 9; i++) rec(p, 'd' + i, 'recognition', 'incorrect', '2026-04-01'); rt = F.route(p, '2026-04-02', ORDER); ok('at most 5 due (early check)', rt.chars.filter(x => x.kind === 'due').length === 5);

// daily goal 5..10, carry-over, review cap
const BIG = Array.from({ length: 60 }, (_, i) => 'z' + i);
ok('goal is clamped to 5..10, default 5', F.clampGoal(3) === 5 && F.clampGoal(11) === 5 && F.clampGoal(7) === 7 && F.emptyProfile().goal === 5);
p = P(); p.goal = 8; rt = F.route(p, '2026-10-01', BIG); ok('goal 8 -> 8 new characters', rt.chars.length === 8 && rt.chars.every(x => x.kind === 'new'));
p = P(); p.goal = 10; rt = F.route(p, '2026-10-01', BIG); ok('goal 10 -> 10 new characters', rt.chars.length === 10);
p = P(); p.goal = 99; ok('invalid goal falls back to 5 when saved and reloaded', F.sanitize({ v: 1, byProfile: { a: p } }).byProfile.a.goal === 5);
p = P(); rt = F.route(p, '2026-10-01', BIG); ok('stop any time: starting nothing is allowed, route is simply left unfinished', rt.chars.length === 5 && rt.done.length === 0);
// raising / lowering the goal during the day
p = P(); F.route(p, '2026-10-02', BIG); rec(p, p.route.chars[0].c, 'recognition', 'correct', '2026-10-02'); F.setGoal(p, 8, '2026-10-02', BIG); ok('raising goal to 8 adds 3 new characters, keeps the 5', p.route.chars.length === 8 && p.goal === 8);
F.setGoal(p, 5, '2026-10-02', BIG); ok('lowering goal removes only unstarted characters', p.route.chars.length === 5 && p.route.chars[0].c === 'z0' && p.route.done.length === 1);
for (let i = 1; i < 5; i++) rec(p, p.route.chars[i].c, 'recognition', 'correct', '2026-10-02'); F.setGoal(p, 5, '2026-10-02', BIG); ok('started characters are never removed even if goal is lower', p.route.chars.length === 5);
// carry-over: day 2 continues what was not finished
p = P(); F.route(p, '2026-10-05', BIG); rec(p, 'z0', 'recognition', 'correct', '2026-10-05'); rec(p, 'z1', 'recognition', 'correct', '2026-10-05');
rt = F.route(p, '2026-10-06', BIG); const kinds = rt.chars.map(x => x.kind + ':' + x.c).join(' ');
ok('next day: 3 unfinished characters from yesterday are carried first (after reviews)', rt.chars.filter(x => x.kind === 'carry').map(x => x.c).join(',') === 'z2,z3,z4');
ok('next day: carried + fresh = goal (5), fresh continue after yesterday', rt.chars.filter(x => x.kind !== 'due').length === 5 && rt.chars.filter(x => x.kind === 'new').map(x => x.c).join(',') === 'z5,z6');
ok('next day order: reviews, carried, fresh', (() => { const k = rt.chars.map(x => x.kind); const order = { due: 0, carry: 1, new: 2 }; return k.every((v, i) => i === 0 || order[k[i - 1]] <= order[v]); })());
ok('nothing is both carried and new', new Set(rt.chars.map(x => x.c)).size === rt.chars.length);
// carry across a gap of several days; finished route carries nothing
rt = F.route(p, '2026-10-12', BIG); ok('after a gap of days, still carries the unfinished ones (not lost)', rt.chars.filter(x => x.kind === 'carry').length === 0 ? false : true);
p = P(); F.route(p, '2026-11-01', BIG); p.route.chars.forEach(x => rec(p, x.c, 'recognition', 'correct', '2026-11-01')); rt = F.route(p, '2026-11-02', BIG); ok('finished yesterday: nothing carried, 5 fresh + reviews', rt.chars.filter(x => x.kind === 'carry').length === 0 && rt.chars.filter(x => x.kind === 'new').length === 5);
// carry over with goal 7: carry counts toward the goal
p = P(); p.goal = 7; F.route(p, '2026-11-05', BIG); rec(p, 'z0', 'recognition', 'correct', '2026-11-05'); rt = F.route(p, '2026-11-06', BIG); ok('goal 7: 6 carried + 1 fresh = 7', rt.chars.filter(x => x.kind === 'carry').length === 6 && rt.chars.filter(x => x.kind === 'new').length === 1);
// reviews: max 5, first
p = P(); for (let i = 0; i < 9; i++) rec(p, 'd' + i, 'recognition', 'incorrect', '2026-12-01'); rt = F.route(p, '2026-12-02', BIG); ok('reviews capped at 5 and listed first', rt.chars.filter(x => x.kind === 'due').length === 5 && rt.chars[0].kind === 'due' && rt.chars.filter(x => x.kind === 'new').length === 5);
// a carried character that was attempted (hinted) but not finished is not duplicated as a review
p = P(); F.route(p, '2026-12-10', BIG); rec(p, 'z0', 'handwriting', 'hinted', '2026-12-10'); rt = F.route(p, '2026-12-11', BIG); ok('attempted-but-unfinished character appears once', rt.chars.filter(x => x.c === 'z0').length === 1);
// summary: untested vs zero, accuracy independent only
p = P(); rec(p, '山', 'recognition', 'correct', '2026-05-01'); rec(p, '山', 'recognition', 'hinted', '2026-05-01'); let s = F.summary(p, '2026-05-01');
ok('accuracy counts only independent correct over all tries', s.acc.recognition.n === 2 && s.acc.recognition.ok === 1); ok('untested skill is absent (not 0)', s.acc.listening === undefined);
ok('streak counts today', s.streak === 1);
// streak across days
p = P(); ['2026-06-01', '2026-06-02', '2026-06-03'].forEach(d => rec(p, '山', 'recognition', 'correct', d)); ok('streak 3', F.summary(p, '2026-06-03').streak === 3);
ok('streak survives until today is played', F.summary(p, '2026-06-04').streak === 3); ok('streak resets after a missed day', F.summary(p, '2026-06-05').streak === 0);
// storage + isolation + sanitize
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
let ls = mem(); let st = F.load(ls); const A = F.profile(st, 'a'), B = F.profile(st, 'b'); rec(A, '山', 'recognition', 'correct', '2026-07-01'); F.save(ls, st);
st = F.load(ls); ok('profiles are isolated', Object.keys(F.profile(st, 'a').trees).length === 1 && Object.keys(F.profile(st, 'b').trees).length === 0);
ls.setItem('zhForest', '{bad json'); ok('corrupt storage loads as empty, no throw', Object.keys(F.load(ls).byProfile).length === 0);
ls.setItem('zhForest', JSON.stringify({ v: 1, byProfile: { a: { stars: -5, trees: { 山: { first: 'nope', skills: {} }, 水: { first: '2026-01-01', skills: { recognition: { n: 'x', ok: 99, stage: 99, due: 'bad', last: 'zzz', days: ['2026-01-01', 'bad'] } } } } } } }));
const sa = F.load(ls).byProfile.a; ok('sanitize drops bad trees and clamps values', !sa.trees['山'] && sa.stars === 0 && sa.trees['水'].skills.recognition.stage === 5 && sa.trees['水'].skills.recognition.days.length === 1);
ls.setItem('zhV2', JSON.stringify({ active: 'kid1' })); ok('active profile read from zhV2 (read-only)', F.activeProfile(ls) === 'kid1'); ls.setItem('zhV2', 'garbage'); ok('fallback profile id', F.activeProfile(ls) === 'default');
// merge
const m1 = F.emptyState(), m2 = F.emptyState(); rec(F.profile(m1, 'a'), '山', 'recognition', 'correct', '2026-08-01'); rec(F.profile(m2, 'a'), '水', 'recognition', 'correct', '2026-08-01'); rec(F.profile(m2, 'a'), '山', 'recognition', 'correct', '2026-08-02'); rec(F.profile(m2, 'a'), '山', 'recognition', 'correct', '2026-08-03');
const mm = F.merge(m1, m2).byProfile.a; ok('merge keeps both trees', !!mm.trees['山'] && !!mm.trees['水']); ok('merge keeps the record with more attempts and unions days', mm.trees['山'].skills.recognition.n === 2 && mm.trees['山'].skills.recognition.days.length === 3);
ok('merge is idempotent', JSON.stringify(F.merge(mm && { v: 1, byProfile: { a: mm } }, { v: 1, byProfile: { a: mm } })) === JSON.stringify({ v: 1, byProfile: { a: F.sanitize({ v: 1, byProfile: { a: mm } }).byProfile.a } }));
// repeats (v8.6): a character comes back only when it is really due
p = P(); F.route(p, '2026-12-21', BIG); rec(p, 'z0', 'handwriting', 'hinted', '2026-12-21'); rec(p, 'z0', 'recognition', 'correct', '2026-12-21'); rec(p, 'z0', 'recognition', 'correct', '2026-12-22'); rec(p, 'z0', 'handwriting', 'hinted', '2026-12-22');
ok('guided tracing does not bring a known character back early', F.dueChars(p, '2026-12-23').length === 0 && F.dueChars(p, '2026-12-25').join('') === 'z0');
p = P(); rec(p, 'z0', 'handwriting', 'hinted', '2026-12-21'); ok('a character that was only traced is still offered as new', F.route(p, '2026-12-22', BIG).chars[0].c === 'z0');
p = P(); rec(p, 'z0', 'listening', 'incorrect', '2026-12-21'); ok('a mistake in a game brings it back tomorrow', F.dueChars(p, '2026-12-22').join('') === 'z0');
rec(p, 'z0', 'recognition', 'correct', '2026-12-22'); ok('one correct review settles it: not due again on another skill', F.dueChars(p, '2026-12-22').length === 0 && F.dueChars(p, '2026-12-23').join('') === 'z0');
p = P(); ['2026-12-01', '2026-12-02', '2026-12-05'].forEach(d => rec(p, 'z0', 'recognition', 'correct', d)); rec(p, 'z0', 'listening', 'correct', '2026-12-06'); ok('an easy game answer does not pull back a well-known character', F.dueChars(p, '2026-12-11').length === 0 && F.dueChars(p, '2026-12-12').length === 1);
p = P(); for (let i = 0; i < 6; i++) rec(p, 'z0', 'listening', 'correct', '2026-12-01'); ok('six right answers in one day move the schedule one step only', p.trees.z0.skills.listening.stage === 1 && p.trees.z0.skills.listening.due === '2026-12-02');
{ const a = F.emptyState(), b = F.emptyState(); [a, b].forEach(s => F.route(F.profile(s, 'k'), '2026-12-01', BIG)); rec(F.profile(a, 'k'), 'z0', 'recognition', 'correct', '2026-12-01'); rec(F.profile(b, 'k'), 'z1', 'recognition', 'correct', '2026-12-01'); ok('same day on two devices: finished characters are combined', F.merge(a, b).byProfile.k.route.done.sort().join() === 'z0,z1'); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
