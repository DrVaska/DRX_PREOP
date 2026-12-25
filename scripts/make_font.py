#!/usr/bin/env python3
"""Make app/assets/fonts/preop-sans-*.woff2: FiraGO with only the characters this app needs.

Needed only when a new symbol is missing from the font:
    pip install fonttools brotli
    python scripts/make_font.py <folder with FiraGO-Regular/Medium/SemiBold/Bold.woff2>
The files come from https://github.com/bBoxType/FiraGO (Fonts/FiraGO_WEB_1001/Roman), licence SIL OFL 1.1.
"Fira" is a reserved font name, so the changed font must have another one: "Preop Sans".
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'app' / 'assets' / 'fonts'
WEIGHTS = {'Regular': 400, 'Medium': 500, 'SemiBold': 600, 'Bold': 700}
# Latin, Cyrillic, Georgian (Mkhedruli, Mtavruli), punctuation, super/subscripts, euro, lari, number sign, arrows, math signs
UNICODES = ('U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DC,U+0400-04FF,U+10D0-10FF,U+1C90-1CBF,U+2010-2015,U+2018-201E,'
            'U+2020-2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+2070-2079,U+2080-2089,U+20AC,U+20BE,U+2116,'
            'U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+2260,U+2264-2265')

OUT.mkdir(parents=True, exist_ok=True)
for style, weight in WEIGHTS.items():
    target = OUT / f'preop-sans-{weight}.woff2'
    # "case" draws Georgian headings in Mtavruli capitals (.caps in the app) while the text itself stays in ordinary letters
    subset.main([str(Path(sys.argv[1]) / f'FiraGO-{style}.woff2'), f'--unicodes={UNICODES}', '--flavor=woff2',
                 '--name-IDs=*', f'--output-file={target}', *(['--layout-features+=case'] if weight == 700 else [])])
    font = TTFont(target)
    names = {1: f'Preop Sans {style}', 3: f'Preop Sans {style} (from FiraGO 1.001)', 4: f'Preop Sans {style}',
             6: f'PreopSans-{style}', 16: 'Preop Sans', 17: style}
    for record in list(font['name'].names):
        if record.nameID in names:
            record.string = names[record.nameID]
        elif record.nameID in (18, 21, 22, 25):
            font['name'].names.remove(record)
    font.save(target)
    print(target.name, target.stat().st_size)

page = (ROOT / 'app' / 'todua_preop_questionnaire_source.html').read_text(encoding='utf-8')
known = TTFont(target).getBestCmap()
print('Used in the app, shown in the device font:', ' '.join(sorted({c for c in page if ord(c) > 126 and ord(c) not in known})))
