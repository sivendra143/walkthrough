import gzip, json, glob, csv, os, urllib.request

def en(v):
    # item_name is a list of {language_tag,value}
    if isinstance(v,list):
        for d in v:
            if isinstance(d,dict) and d.get('language_tag','').startswith('en'):
                return d.get('value','').strip()
    return ''
def ptype(v):
    if isinstance(v,list):
        for d in v:
            if isinstance(d,dict) and d.get('value'): return d['value']
    if isinstance(v,dict): return v.get('value','')
    return str(v or '')

meta={}
for f in glob.glob('/tmp/abolist/listings/metadata/*.json.gz'):
    with gzip.open(f,'rt') as fh:
        for line in fh:
            try: d=json.loads(line)
            except: continue
            iid=d.get('item_id')
            if not iid: continue
            meta[iid]=(en(d.get('item_name')), ptype(d.get('product_type')))
geo={}
with gzip.open('/tmp/abo.csv.gz','rt') as fh:
    for r in csv.DictReader(fh): geo[r['3dmodel_id']]=r

cand=[]
for iid,r in geo.items():
    nm,pt=meta.get(iid,('',''))
    if not nm or not pt: continue
    try:
        ex,ey,ez=float(r['extent_x'] or 0),float(r['extent_y'] or 0),float(r['extent_z'] or 0)
        v=int(r['vertices'] or 0)
    except: continue
    cand.append(dict(id=iid,name=nm,pt=pt,path=r['path'],v=v,img=int(r['image_height_max'] or 0),ex=ex,ey=ey,ez=ez))

def pick(pt, lo, hi, axis='ex', vmin=1500, vmax=120000, n=1, taken=()):
    sel=[c for c in cand if c['pt']==pt and lo<=c[axis]<=hi and vmin<=c['v']<=vmax and c['id'] not in taken]
    # prefer 2048 textures (smaller files) then richer geometry
    sel.sort(key=lambda c:(c['img'], -c['v']))
    return sel[:n]

taken=set(); chosen=[]
def add(items,tag):
    for c in items:
        if c['id'] in taken: continue
        taken.add(c['id']); c['tag']=tag; chosen.append(c)

add(pick('SOFA',2.0,2.7,'ex',n=1,taken=taken),'sofa-3seat')
add(pick('SOFA',1.5,1.95,'ex',n=1,taken=taken),'sofa-2seat')
add(pick('CHAIR',0.75,1.1,'ex',vmin=8000,n=1,taken=taken),'armchair')
add(pick('BED',1.45,2.0,'ex',n=1,taken=taken),'bed')
add(pick('TABLE',1.25,2.0,'ex',vmin=1500,n=1,taken=taken),'dining-table')
add(pick('TABLE',0.75,1.2,'ex',vmin=1500,n=1,taken=taken),'coffee-table')
add(pick('CHAIR',0.42,0.68,'ex',vmin=2000,n=2,taken=taken),'dining-chair')
add(pick('LAMP',1.3,1.9,'ey',vmin=1000,n=1,taken=taken),'floor-lamp')
add(pick('LAMP',0.3,0.65,'ey',vmin=1000,n=1,taken=taken),'table-lamp')
add(pick('RUG',1.5,2.6,'ex',vmin=100,n=1,taken=taken),'rug')
add(pick('CABINET',0.9,1.6,'ex',vmin=2000,n=1,taken=taken),'cabinet')
add(pick('SHELF',0.8,1.6,'ex',vmin=2000,n=1,taken=taken),'shelf')

OUT='/workspace/lib-build/raw/abo'
os.makedirs(OUT,exist_ok=True)
for c in chosen:
    print(f"{c['tag']:14s} {c['id']} {c['pt']:10s} v{c['v']:6d} img{c['img']} dims {c['ex']:.2f}x{c['ey']:.2f}x{c['ez']:.2f}  {c['name'][:70]}")
    url=f"https://amazon-berkeley-objects.s3.amazonaws.com/3dmodels/original/{c['path']}"
    dst=os.path.join(OUT,f"{c['id']}.glb")
    if os.path.exists(dst) and os.path.getsize(dst)>0: continue
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (asset-library build)'})
        with urllib.request.urlopen(req,timeout=110) as r, open(dst+'.part','wb') as fh:
            while True:
                b=r.read(1<<20)
                if not b: break
                fh.write(b)
        os.replace(dst+'.part',dst)
    except Exception as e:
        print('   DL ERR',type(e).__name__,e)
json.dump(chosen,open('/workspace/lib-build/abo_chosen.json','w'),indent=1)
