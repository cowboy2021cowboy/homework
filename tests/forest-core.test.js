const F = require('../js/forest-core.js'); let pass = 0, fail = 0;
const ok = (n, c) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const P = () => F.emptyProfile(), id = (() => { let i = 0; return () => 'e' + (++i); })();
const rec = (p, c, sk, r, day) => F.record(p, { id: id(), c, skill: sk, result: r }, day);
// validation + dedupe
let p = P(); ok('rejects bad skill', !rec(p, '山', 'speaking', 'correct', '2026-01-01').applied);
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
rt = F.route(p, '2026-03-02', ORDER); ok('next day: due reviews first, then new', rt.chars[0].kind === 'due' && rt.chars.filter(x => x.kind === 'new').length === 5 && rt.chars.some(x => x.c === '山'));
ok('no character is both due and new', new Set(rt.chars.map(x => x.c)).size === rt.chars.length);
p = P(); for (let i = 0; i < 9; i++) rec(p, 'd' + i, 'recognition', 'incorrect', '2026-04-01'); rt = F.route(p, '2026-04-02', ORDER); ok('at most 5 due', rt.chars.filter(x => x.kind === 'due').length === 5);

// bigger route: 5 baseline, 7 / 10 only when the last week shows ability
p = P(); ok('no history: 5 new', F.newTarget(p, '2026-09-10') === 5);
for (let i = 0; i < 12; i++) rec(p, 'a' + i, 'recognition', i < 10 ? 'correct' : 'incorrect', '2026-09-08'); ok('12 answers at 83%: 7 new', F.newTarget(p, '2026-09-10') === 7);
p = P(); for (let i = 0; i < 12; i++) rec(p, 'a' + i, 'recognition', i < 7 ? 'correct' : 'incorrect', '2026-09-08'); ok('12 answers at 58%: stays 5', F.newTarget(p, '2026-09-10') === 5);
p = P(); for (let i = 0; i < 22; i++) rec(p, 'a' + i, 'recognition', 'correct', '2026-09-08'); ok('22 answers all correct: 10 new', F.newTarget(p, '2026-09-10') === 10);
p = P(); for (let i = 0; i < 10; i++) rec(p, 'b' + i, 'recognition', 'correct', '2026-09-01'); ok('old history (outside 7 days) is ignored', F.newTarget(p, '2026-09-10') === 5);
const BIG = Array.from({ length: 40 }, (_, i) => 'z' + i);
p = P(); rt = F.route(p, '2026-10-01', BIG); ok('route has 5 new', rt.chars.length === 5);
ok('cannot extend before the route is finished', F.canExtend(p, '2026-10-01') === 0);
rt.chars.forEach(x => rec(p, x.c, 'recognition', 'correct', '2026-10-01')); ok('route finished + 100% today: can add 5 more', F.canExtend(p, '2026-10-01') === 5);
ok('extend adds exactly 5 new, none duplicated', F.extend(p, '2026-10-01', BIG) === 5 && p.route.chars.length === 10 && new Set(p.route.chars.map(x => x.c)).size === 10);
ok('after extending, route is unfinished again', F.canExtend(p, '2026-10-01') === 0);
p.route.chars.slice(5).forEach(x => rec(p, x.c, 'recognition', 'correct', '2026-10-01')); ok('10 new is the daily maximum', F.canExtend(p, '2026-10-01') === 0 && F.extend(p, '2026-10-01', BIG) === 0);
p = P(); rt = F.route(p, '2026-10-02', BIG); rt.chars.forEach((x, i) => rec(p, x.c, 'recognition', i < 2 ? 'correct' : 'incorrect', '2026-10-02')); ok('route finished but accuracy low: no extension', F.canExtend(p, '2026-10-02') === 0);
p = P(); for (let i = 0; i < 22; i++) rec(p, 'a' + i, 'recognition', 'correct', '2026-11-01'); rt = F.route(p, '2026-11-02', BIG); ok('able child: route of 10 new plus due reviews, reviews first', rt.chars.filter(x => x.kind === 'new').length === 10 && rt.chars.filter(x => x.kind === 'due').length === 5 && rt.chars[0].kind === 'due');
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
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
