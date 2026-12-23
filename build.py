#!/usr/bin/env python3
"""Join source/ into one playable index.html: python3 build.py"""
import base64, json, pathlib
here = pathlib.Path(__file__).parent
src = here / 'source'
sounds = {f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((src / 'sounds').glob('*.mp3'))}
game = ''.join(f.read_text() for f in sorted((src / 'js').glob('*.js')))
voices = {f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((src / 'voices').glob('*.mp3'))}
game = game.replace('/*SOUNDS*/', json.dumps(sounds)).replace('/*VOICES*/', json.dumps(voices)).replace('/*BRITAIN*/', base64.b64encode((src / 'images/britain.jpg').read_bytes()).decode()).replace('/*LINES*/', json.dumps(json.loads((src / 'lines.json').read_text())))
(here / 'index.html').write_text((src / 'page.html').read_text().replace('/*FONT*/', base64.b64encode((src / 'fonts/map.woff2').read_bytes()).decode()).replace('/*GAME*/', game))
print(f'index.html: {(here / "index.html").stat().st_size // 1024} KB, {len(sounds)} sounds, {len(voices)} voice clips')
