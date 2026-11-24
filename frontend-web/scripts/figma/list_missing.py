"""Liste les frames 1440 d'une page Figma (XML get_metadata) absentes de visual-tests/screens.json.
Usage : python3 list_missing.py page.xml W053 W059 > missing.json"""
import json, re, sys, unicodedata, xml.etree.ElementTree as ET

def slug(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').replace('’', '').replace("'", '')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

xml, lo, hi = sys.argv[1], int(sys.argv[2][1:]), int(sys.argv[3][1:])
t = open(xml).read()
root = ET.fromstring('<r>' + re.sub(r'&(?!amp;|lt;|gt;|quot;|apos;|#)', '&amp;', t) + '</r>')
have = {s['id'] for s in json.load(open('visual-tests/screens.json'))}
out = []
for canvas in root:
    for sec in canvas:
        m = re.match(r'W-(\d+)', sec.get('name', ''))
        if not m or not lo <= int(m.group(1)) <= hi: continue
        n = int(m.group(1))
        for f in sec:
            name = f.get('name', '')
            if f.tag != 'frame' or not name.endswith('1440×1024') and '— 1440' not in name: continue
            code = re.match(r'W-\d+([A-G])', name)
            if not code: continue
            light = 'Clair' in name
            body = re.sub(r'^W-\d+[A-G] — ', '', name).rsplit(' — ', 1)[0]
            parts = [p for p in body.split(' · ') if p not in ('Sombre', 'Clair', 'Normal')]
            s = slug(' '.join(parts))
            base = f'W{n:03d}-{s}'
            out.append({'n': n, 'kind': code.group(1), 'light': light, 'slug': s, 'id': base + ('L' if light else '') + '-1440',
                        'node': f.get('id'), 'sec': sec.get('id'), 'x': int(float(f.get('x'))), 'y': int(float(f.get('y'))), 'name': name,
                        'have': (base + ('L' if light else '') + '-1440') in have})
json.dump(out, sys.stdout, ensure_ascii=False, indent=0)
