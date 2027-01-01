import json, os, sys, urllib.request
from PIL import Image
BASE='https://api.polyhaven.com/files/'
OUT='assets/models'
IDS=sys.argv[1:] or ['sofa_02','CoffeeTable_01','dining_chair_02','drawer_cabinet','modern_ceiling_lamp_01','metal_office_desk','mid_century_lounge_chair','calathea_orbifolia_01']
os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36'}
def get(u, p):
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    req = urllib.request.Request(u, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r, open(p, 'wb') as f:
        f.write(r.read())
    return p
man = {}
for i in IDS:
    try:
        d = json.load(urllib.request.urlopen(urllib.request.Request(BASE+i, headers=UA), timeout=30))
        g = d['gltf']['1k']['gltf']
        root = os.path.join(OUT, i); os.makedirs(root, exist_ok=True)
        gl = get(g['url'], os.path.join(root, i + '.gltf'))
        for rel, meta in g['include'].items():
            p = get(meta['url'], os.path.join(root, rel))
            if p.lower().endswith('.jpg'):
                im = Image.open(p).convert('RGB'); im.thumbnail((1024, 1024), Image.LANCZOS)
                wp = p[:-4] + '.webp'; im.save(wp, 'WEBP', quality=80, method=4); os.remove(p)
        # rewrite uris in the gltf
        txt = open(gl).read()
        txt = txt.replace('.jpg"', '.webp"')
        open(gl, 'w').write(txt)
        man[i] = {'file': f'{i}/{i}.gltf'}
        print(i, 'ok', sum(os.path.getsize(os.path.join(dp,f)) for dp,_,fs in os.walk(root) for f in fs)//1024, 'KB')
    except Exception as e:
        print(i, 'FAIL', e)
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
