const fs = require('fs'); let fail = 0; const v = JSON.parse(fs.readFileSync('version.json', 'utf8')).v;
for (const f of ['chinese.html', 'lesson.html', 'huaben.html', 'games/panda-chef/index.html', 'games/voice-dragon/index.html', 'voice-check.html', 'games/hanzi-kart/index.html', 'games/hanzi-treasure/index.html', 'cartoons/panda-supermarket/index.html', 'cartoons/supermarket-motion-demo/index.html', 'cartoons/supermarket-motion-premium/index.html', 'cartoons/supermarket-v4/index.html', 'world/index.html']) {
  const s = fs.readFileSync(f, 'utf8'), m = s.match(/var V = '([^']+)'/);
  if (!m || m[1] !== v) { console.log('FAIL', f, 'embedded', m && m[1], 'vs version.json', v); fail++; }
  const old = (s.match(/\?v=[0-9][0-9.]*/g) || []).filter(x => x !== '?v=' + v);
  if (old.length) { console.log('FAIL', f, 'stale asset versions', old); fail++; }
}
console.log(fail ? fail + ' failed' : 'version ok: ' + v); process.exit(fail ? 1 : 0);
