#!/usr/bin/env python3
"""Join source/ into one playable index.html: python3 build.py"""
import base64, json, pathlib
here = pathlib.Path(__file__).parent; src = here / 'source'
b64 = lambda f: base64.b64encode(f.read_bytes()).decode()
clips = lambda d: json.dumps({f.stem: b64(f) for f in sorted((src / d).glob('*.mp3'))})
game = ''.join(f.read_text() + '\n' for f in sorted((src / 'js').glob('*.js')))
game = game.replace('/*SOUNDS*/', clips('sounds')).replace('/*VOICES*/', clips('voices'))
(here / 'index.html').write_text((src / 'page.html').read_text().replace('/*FONT*/', b64(src / 'fonts/map.woff2')).replace('/*GAME*/', game))
print('index.html', (here / 'index.html').stat().st_size // 1024, 'KB')
