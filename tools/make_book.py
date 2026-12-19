#!/usr/bin/env python3
"""Build a picture-book manifest + recorded zh-CN clips from a small spec.
   python3 tools/make_book.py books/<dir>/spec.json
Spec: id,title,titleEnglish,theme,level,ageRange,provenance,pages[{text,pinyin,english,segments,alt,targetCharacters,hotspots[[word,x,y]]}],
      dict{word:[pinyin,english]}, quiz[{question,options,answer}], builders:"all"
Writes book.json next to the spec and audio/cNNN.mp3 (Google Translate zh-CN voice via gTTS: family use only, see licenseNote)."""
import json, os, re, sys, time
from gtts import gTTS
spec_path = sys.argv[1]; D = os.path.dirname(spec_path); S = json.load(open(spec_path, encoding='utf8'))
PUN = re.compile(r'^[，。！？：；、“”]+$'); dic = S['dict']; ids = {w: 'h%02d' % i for i, w in enumerate(dic)}
pages = []; texts = []
for i, p in enumerate(S['pages']):
    assert ''.join(p['segments']) == p['text'], p['text']
    hs = [dict(id=ids[w], word=w, pinyin=dic[w][0], english=dic[w][1], x=x, y=y) for w, x, y in p['hotspots']]
    pages.append(dict(id='p%02d' % (i + 1), image='images/%02d.webp' % (i + 1), alt=p['alt'], text=p['text'], pinyin=p['pinyin'], english=p['english'], segments=p['segments'],
                      words=[s for s in p['segments'] if not PUN.match(s)], targetCharacters=p.get('targetCharacters', []), hotspots=hs))
    texts += [p['text']] + [s for s in p['segments'] if not PUN.match(s)] + [h['word'] for h in hs]
acts = {}
for p in pages:
    t = [s for s in p['segments'] if not PUN.match(s)]; acts[p['id']] = dict(type='sentence-builder', tiles=t, answer=t)
quiz = [dict(id='q%d' % (i + 1), question=q['question'], options=q['options'], answer=q['answer'], skill='reading_comprehension') for i, q in enumerate(S['quiz'])]
for q in quiz: texts += [q['question'] + '？', q['question']] + q['options']
uniq = []; [uniq.append(t) for t in texts if t not in uniq]
os.makedirs(os.path.join(D, 'audio'), exist_ok=True); clips = {}; byfile = {}
for i, t in enumerate(uniq):
    base = t.rstrip('？')                       # "q？" and "q" share one clip
    if base in byfile and t != base: clips[t] = byfile[base]; continue
    f = 'audio/c%03d.mp3' % len(byfile)
    for _ in range(3):
        try: gTTS(base, lang='zh-CN').save(os.path.join(D, f)); break
        except Exception: time.sleep(2)
    else: raise SystemExit('TTS failed: ' + t)
    byfile[base] = f; clips[t] = f
book = dict(schemaVersion=1, id=S['id'], title=S['title'], titleEnglish=S['titleEnglish'], theme=S['theme'], level=S['level'], ageRange=S['ageRange'], status='published',
            cover='images/cover.webp', review=S['review'], provenance=S['provenance'], targetWords=S.get('targetWords', []), targetCharacters=S.get('targetCharacters', []),
            pages=pages, activities=acts, quiz=quiz,
            audio=dict(engine='Google Translate zh-CN voice (gTTS)', generated=time.strftime('%d %b %Y'), licenseNote='Not licensed for commercial release; replace with licensed recordings before any paid or public product.', clips=clips))
json.dump(book, open(os.path.join(D, 'book.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(pages), 'pages,', len(byfile), 'clips')
