#!/usr/bin/env python3
"""Adds recorded zh-CN clips (gTTS: Google Translate voice, FAMILY USE ONLY) to books that only had the device voice.
Usage (repo root): python3 tools/add_book_audio.py book-id [book-id ...]   Clips go to books/<id>/audio/cNNN.mp3 and book.json gets an `audio` block."""
import json, os, re, sys, time
from gtts import gTTS
PUN = re.compile(r'^[，。！？：；、“”]+$')
for bid in sys.argv[1:]:
    D = 'books/' + bid; bp = D + '/book.json'; b = json.load(open(bp, encoding='utf8')); texts = []
    for p in b['pages']:
        texts += [p['text']] + [s for s in p.get('segments', []) if not PUN.match(s)] + [h['word'] for h in p.get('hotspots', [])]
    for q in b.get('quiz', []): texts += [q['question'] + '？', q['question']] + q['options']
    uniq = []; [uniq.append(t) for t in texts if t not in uniq]
    os.makedirs(D + '/audio', exist_ok=True); clips = {}; byfile = {}
    for t in uniq:
        base = t.rstrip('？')
        if base in byfile: clips[t] = byfile[base]; continue
        f = 'audio/c%03d.mp3' % len(byfile)
        for _ in range(4):
            try: gTTS(base, lang='zh-CN').save(D + '/' + f); break
            except Exception: time.sleep(2)
        else: raise SystemExit('TTS failed: ' + t)
        byfile[base] = f; clips[t] = f
    b['audio'] = dict(engine='Google Translate zh-CN voice (gTTS)', generated=time.strftime('%d %b %Y'), licenseNote='Not licensed for commercial release; replace with licensed recordings before any paid or public product.', clips=clips)
    b['provenance']['audio'] = 'Google Translate zh-CN voice (gTTS), family use only'
    b['provenance']['series'] = 'short-books'
    json.dump(b, open(bp, 'w', encoding='utf8'), ensure_ascii=False, indent=2); print(bid, len(byfile), 'clips')
