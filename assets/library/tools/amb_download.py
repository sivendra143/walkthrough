import os, urllib.request, zipfile, io, concurrent.futures

OUT="/workspace/lib-build/raw/ambientcg"
ASSETS=[
 "Concrete034","Concrete049","PaintedPlaster017","Plaster001","Bricks097","Tiles074","Tiles141",
 "Marble012","WoodFloor051","Wood099","Asphalt033","Grass004","Metal064","Fabric085","Carpet016","Gravel043",
]
KEEP=("Color","NormalGL","Roughness","AmbientOcclusion","Metalness")
def get(url, timeout=120):
    req=urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0 (asset-library build)"})
    with urllib.request.urlopen(req, timeout=timeout) as r: return r.read()
def job(args):
    aid,res=args
    d=os.path.join(OUT,aid,res.lower())
    if os.path.isdir(d) and any(f.endswith('.jpg') for f in os.listdir(d)): return f"{aid} {res} skip"
    url=f"https://ambientcg.com/get?file={aid}_{res}-JPG.zip"
    try:
        data=get(url)
        z=zipfile.ZipFile(io.BytesIO(data))
        os.makedirs(d,exist_ok=True)
        n=0
        for info in z.infolist():
            fn=os.path.basename(info.filename)
            if not fn.lower().endswith('.jpg'): continue
            if not any(k in fn for k in KEEP): continue
            # normalise name: <Asset>_<RES>-JPG_Color.jpg -> color.jpg
            part=fn.rsplit('_',1)[-1].lower().replace('.jpg','')
            open(os.path.join(d,f"{part}.jpg"),'wb').write(z.read(info)); n+=1
        return f"{aid} {res} ok {n} maps {len(data)//1024}KB zip"
    except Exception as e:
        return f"{aid} {res} ERR {type(e).__name__} {e}"
jobs=[(a,r) for a in ASSETS for r in ("1K","2K")]
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
    for f in concurrent.futures.as_completed([ex.submit(job,j) for j in jobs]):
        print(f.result(), flush=True)
