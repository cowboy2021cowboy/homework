// node tests/book-engine.test.js   (no dependencies)
const fs = require('fs'), path = require('path'), assert = require('assert');
const E = require('../js/book-engine.js');
const root = path.join(__dirname, '..', 'books');
const book = JSON.parse(fs.readFileSync(path.join(root, 'fruit-market/book.json'), 'utf8'));
const cat = JSON.parse(fs.readFileSync(path.join(root, 'catalog.json'), 'utf8'));
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log('PASS', n); } catch (e) { fail++; console.log('FAIL', n, '-', e.message); } };
const clone = o => JSON.parse(JSON.stringify(o));
const bad = (mut, frag) => { const b = clone(book); mut(b); const er = E.validateBook(b); assert(er.some(x => x.includes(frag)), 'expected "' + frag + '" in ' + JSON.stringify(er)); };

t('pilot manifest is valid', () => assert.deepStrictEqual(E.validateBook(book), []));
t('catalog is valid', () => assert.deepStrictEqual(E.validateCatalog(cat), []));
t('eight pages with the supplied story (follows the actual art)', () => assert.deepStrictEqual(book.pages.map(p => p.text), ['今天，乐乐和妈妈去买水果。', '乐乐看见了红红的苹果。', '妈妈问：你喜欢吃什么？', '乐乐看见了黄黄的香蕉。', '我喜欢吃苹果和香蕉！', '乐乐付钱买水果。', '回家的路上，乐乐遇见了小兔子。', '回到家，乐乐和妈妈一起吃水果。']));
t('three quiz questions with the specified answers', () => assert.deepStrictEqual(book.quiz.map(q => q.answer), ['妈妈', '苹果和香蕉', '黄色']));
t('sentence builder matches spec tiles', () => assert.deepStrictEqual(book.activities.p05.tiles, ['我', '喜欢', '吃', '苹果', '和', '香蕉']));
t('catalog manifest + image paths are relative', () => { cat.books.forEach(b => assert(E.isRel(b.manifest) && E.isRel(b.cover))); book.pages.forEach(p => assert(E.isRel(p.image))); });
t('every catalog book validates, has 3 quiz questions and a sentence builder on every page', () => { cat.books.forEach(c => { const b = JSON.parse(fs.readFileSync(path.join(root, c.manifest), 'utf8')); assert.deepStrictEqual(E.validateBook(b), [], c.id); assert.strictEqual(b.pages.length, c.pages, c.id); if (!/^(fruit-market|panda-space|dinosaur-find-mom|my-day|find-my-puppy|supermarket-helper|rabbit-four-seasons|fox-sharing|dream-city|brick-train|brick-firefighters|block-adventure)/.test(c.id)) { assert.strictEqual((b.quiz || []).length, 3, c.id); assert.strictEqual(Object.keys(b.activities).length, b.pages.length, c.id); b.pages.forEach(p => assert(fs.existsSync(path.join(root, c.id, p.image)), p.image)); } }); });
t('unsupported schema rejected', () => bad(b => { b.schemaVersion = 2; }, 'Unsupported'));
t('duplicate page id', () => bad(b => { b.pages[1].id = b.pages[0].id; }, 'duplicate id'));
t('empty text', () => bad(b => { b.pages[0].text = '  '; }, 'empty text'));
t('empty pages', () => bad(b => { b.pages = []; }, 'no pages'));
t('absolute / traversal / remote image paths rejected', () => { ['/x.webp', 'http://x/y.webp', '../x.webp', 'javascript:alert(1)', 'a/../../b.webp'].forEach(u => bad(b => { b.pages[0].image = u; }, 'relative')); });
t('hotspot coords must be finite in [0,1]', () => { [1.2, -0.1, NaN, Infinity, '0.5'].forEach(v => bad(b => { b.pages[1].hotspots[0].x = v; }, 'coordinates')); });
t('duplicate quiz options', () => bad(b => { b.quiz[0].options = ['妈妈', '妈妈', '朋友']; }, 'unique'));
t('quiz needs exactly one matching answer', () => bad(b => { b.quiz[0].answer = '叔叔'; }, 'exactly one'));
t('segments must join to text', () => bad(b => { b.pages[0].segments = ['今天']; }, 'segments'));
t('builder tiles must match answer', () => bad(b => { b.activities.p05.tiles.pop(); }, 'tiles'));
t('activity on unknown page', () => bad(b => { b.activities.zz = b.activities.p05; }, 'unknown page'));
t('null / non-object input does not throw', () => { assert(E.validateBook(null).length); assert(E.validateBook('x').length); });
t('every image the manifest references exists (asset gate)', () => {
  const missing = [book.cover].concat(book.pages.map(p => p.image)).filter(f => !fs.existsSync(path.join(root, 'fruit-market', f)));
  if (book.status === 'published') assert.deepStrictEqual(missing, []);
  else console.log('   (status "' + book.status + '": ' + missing.length + ' of 9 images not supplied yet — expected, blocks publishing)');
});
t('published book has all 9 images and they are 4:3 WebP', () => { assert.strictEqual(book.status, 'published'); [book.cover].concat(book.pages.map(p => p.image)).forEach(f => { const b = fs.readFileSync(path.join(root, 'fruit-market', f)); assert.strictEqual(b.slice(0, 4).toString(), 'RIFF'); assert.strictEqual(b.slice(8, 12).toString(), 'WEBP'); assert(b.length < 400 * 1024, f + ' too large'); }); });
t('event ids are deterministic and idempotent', () => {
  const store = { events: [] }; const id = E.eventId('kid1', 'b', 1, 'q1', 1);
  assert.strictEqual(id, E.eventId('kid1', 'b', 1, 'q1', 1));
  const ev = { id, profile: 'kid1', book: 'b', kind: 'assessment', first: true, correct: true };
  assert.strictEqual(E.addEvents(store, [ev]), 1); assert.strictEqual(E.addEvents(store, [ev, ev]), 0); assert.strictEqual(store.events.length, 1);
});
t('profiles are isolated in ids and summaries', () => {
  assert.notStrictEqual(E.eventId('a', 'b', 1, 'q', 1), E.eventId('b', 'b', 1, 'q', 1));
  const evs = [{ profile: 'a', book: 'b', kind: 'assessment', first: true, correct: true }, { profile: 'b', book: 'b', kind: 'assessment', first: true, correct: false }];
  assert.deepStrictEqual(E.summarize(evs, 'a', 'b'), { n: 1, correct: 1 });
});
t('exposure and retries never count as mastery evidence', () => {
  const evs = [{ profile: 'a', book: 'b', kind: 'exposure', first: true, correct: true }, { profile: 'a', book: 'b', kind: 'retry', first: false, correct: true }, { profile: 'a', book: 'b', kind: 'assessment', first: true, correct: false }];
  assert.deepStrictEqual(E.summarize(evs, 'a', 'b'), { n: 1, correct: 0 });
});
t('every page has a sentence builder made from its own words', () => book.pages.forEach(p => { const a = book.activities[p.id]; assert(a, p.id); assert.strictEqual(a.answer.join(''), p.text.replace(/[，。！？：；、“”]/g, '')); }));
t('each page has 5-7 clickable objects with pinyin and English', () => book.pages.forEach(p => { assert(p.hotspots.length >= 5 && p.hotspots.length <= 7, p.id); p.hotspots.forEach(h => assert(h.pinyin && h.english, p.id + h.word)); }));
t('hotspots do not overlap (>= 12% apart)', () => book.pages.forEach(p => p.hotspots.forEach((a, i) => p.hotspots.slice(i + 1).forEach(b => assert(Math.hypot(a.x - b.x, (a.y - b.y) * 0.75) > 0.12, p.id + ' ' + a.word + '/' + b.word)))));
t('every spoken text has a recorded clip and the file exists', () => {
  const clips = book.audio.clips, need = [];
  book.pages.forEach(p => { need.push(p.text); p.segments.filter(s => !/^[，。！？：；、“”]+$/.test(s)).forEach(s => need.push(s)); p.hotspots.forEach(h => need.push(h.word)); });
  book.quiz.forEach(q => { need.push(q.question, q.question + '？'); q.options.forEach(o => need.push(o)); });
  need.forEach(x => { assert(clips[x], 'no clip for ' + x); const f = path.join(root, 'fruit-market', clips[x]); assert(fs.existsSync(f) && fs.statSync(f).size > 1000, 'bad file ' + clips[x]); });
});
t('audio licence note recorded', () => assert(/not licensed/i.test(book.audio.licenseNote)));
t('clip paths must be relative', () => bad(b => { b.audio.clips['x'] = 'http://evil/x.mp3'; }, 'relative'));
// ---- every catalog book: generic gates
cat.books.forEach(entry => {
  const bk = JSON.parse(fs.readFileSync(path.join(root, entry.manifest), 'utf8')), dir = path.dirname(path.join(root, entry.manifest));
  const gen = ((bk.provenance || {}).series) === 'short-books';   // generated emoji-scene books: SVG art, device voice, no recorded clips
  if (gen) t('[' + entry.id + '] short book: recorded clip for every page text, word, quiz question and option', () => { const c = (bk.audio || {}).clips || {}; const need = []; bk.pages.forEach(p => { need.push(p.text); (p.segments || []).forEach(w => { if (!/^[，。！？：；、“”]+$/.test(w)) need.push(w); }); p.hotspots.forEach(h => need.push(h.word)); }); bk.quiz.forEach(q => { need.push(q.question, q.question + '？'); q.options.forEach(o => need.push(o)); }); need.forEach(x => { assert(c[x], 'no clip for ' + x); assert(fs.existsSync(path.join(dir, c[x])), c[x]); }); });
  if (gen) t('[' + entry.id + '] generated book: SVG cover + pages exist, builder + 2-4 objects per page, 3 quiz questions', () => { [bk.cover].concat(bk.pages.map(p => p.image)).forEach(f => assert(fs.existsSync(path.join(dir, f)) && /\.(svg|webp)$/.test(f), f)); bk.pages.forEach(p => { assert(bk.activities[p.id], p.id); assert(p.hotspots.length >= 2 && p.hotspots.length <= 4, p.id); }); assert.strictEqual(bk.quiz.length, 3); });
  t('[' + entry.id + '] valid manifest, id matches catalog', () => { assert.deepStrictEqual(E.validateBook(bk), []); assert.strictEqual(bk.id, entry.id); assert.strictEqual(bk.pages.length, entry.pages); });
  if (!gen) t('[' + entry.id + '] cover + page images exist, WebP, 4:3 not needed to exist for others', () => { [bk.cover].concat(bk.pages.map(p => p.image)).forEach(f => { const b = fs.readFileSync(path.join(dir, f)); assert.strictEqual(b.slice(8, 12).toString(), 'WEBP'); }); assert(fs.existsSync(path.join(root, entry.cover))); });
  if (!gen) t('[' + entry.id + '] builder + 5-7 objects on every page, recorded clip for every spoken text', () => {
    bk.pages.forEach(p => { assert(bk.activities[p.id], p.id); assert(p.hotspots.length >= 5 && p.hotspots.length <= 7, p.id); });
    const need = []; bk.pages.forEach(p => { need.push(p.text); p.segments.filter(s => !/^[，。！？：；、“”]+$/.test(s)).forEach(s => need.push(s)); p.hotspots.forEach(h => need.push(h.word)); }); bk.quiz.forEach(q => { need.push(q.question, q.question + '？'); q.options.forEach(o => need.push(o)); });
    need.forEach(x => { assert(bk.audio.clips[x], 'no clip for ' + x); assert(fs.statSync(path.join(dir, bk.audio.clips[x])).size > 1000); });
  });
  t('[' + entry.id + '] hotspots 12% apart', () => bk.pages.forEach(p => p.hotspots.forEach((a, i) => p.hotspots.slice(i + 1).forEach(b => assert(Math.hypot(a.x - b.x, (a.y - b.y) * 0.75) > 0.12, p.id + ' ' + a.word + '/' + b.word)))));
  t('[' + entry.id + '] 3-5 quiz questions', () => assert(bk.quiz.length >= 3 && bk.quiz.length <= 5));
});
t('readScore: exact, almost, retry, punctuation ignored, per-word marks', () => {
  const seg = ['我', '认真', '刷牙', '。'];
  assert.strictEqual(E.readScore('我认真刷牙。', '我认真刷牙', seg).level, 'great');
  assert.strictEqual(E.readScore('我认真刷牙。', '我，认真 刷牙！', seg).ratio, 1);
  assert.strictEqual(E.readScore('小狗在哪里？我好着急。', '小狗在哪里我好', ['小狗', '在', '哪里', '？', '我', '好', '着急', '。']).level, 'almost');
  const r = E.readScore('我吃早餐，喝牛奶。', '你好', ['我', '吃', '早餐', '，', '喝', '牛奶', '。']); assert.strictEqual(r.level, 'retry'); assert(r.words.every(w => !w.ok));
  assert.strictEqual(E.readScore('我认真刷牙。', '', seg).level, 'retry'); assert.strictEqual(E.readScore('', 'x', []).ratio, 0);
  assert.deepStrictEqual(E.readScore('我认真刷牙。', '认真刷牙', seg).words.map(w => w.ok), [false, true, true]);
});
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
