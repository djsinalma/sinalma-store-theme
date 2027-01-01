#!/usr/bin/env python3
"""Writes docs/translations.json (English text -> German / Spanish) into locales/en.default.json, de.json and es.json.

Run from the repo root after changing a shop text or a translation:  python3 docs/build-translations.py
The key is the md5 of the English text, exactly as snippets/sa-t.liquid computes it.
"""
import hashlib, json, re

def key(text):
    plain = re.sub(r'<[^>]*>', '', text).replace('&amp;', '&').strip().lower()
    return 't' + hashlib.md5(plain.encode('utf-8')).hexdigest() + '_html'

rows = json.load(open('docs/translations.json', encoding='utf-8'))
for lang, path in (('en', 'locales/en.default.json'), ('de', 'locales/de.json'), ('es', 'locales/es.json')):
    source = re.sub(r'^\s*/\*.*?\*/', '', open(path, encoding='utf-8').read(), flags=re.S)
    data = json.loads(source)
    data['sa'] = {'copy': {key(r['en']): r[lang] for r in rows}}
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')
