import json, os, subprocess, urllib.request, urllib.parse, sys
from PIL import Image
API="https://api.github.com/repos/microsoft/Microsoft-Rocketbox/contents/Assets/Avatars/Adults"
RAW="https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Avatars/Adults"
GT="/workspace/nodetools/node_modules/.bin/gltf-transform"
FBX="/workspace/nodetools/node_modules/fbx2gltf/bin/Linux/FBX2glTF"
OUT="/workspace/lib-build/out"
WORK="/tmp/rb"
os.makedirs(WORK,exist_ok=True)

def get(url, timeout=120, binary=True):
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (asset-library build)"})
    with urllib.request.urlopen(req,timeout=timeout) as r: return r.read() if binary else r.read().decode()

def listing(p):
    return json.loads(get(f"{API}/{p}", binary=False))

for av in sys.argv[1:]:
    final=os.path.join(OUT, f"rockbox_{av}.glb")
    if os.path.exists(final):
        print(av,"skip"); continue
    try:
        texs=[x['name'] for x in listing(f"{av}/Textures")]
        want=[t for t in texs if t.endswith('.tga') and any(k in t.lower() for k in ('color','normal'))]
        d=os.path.join(WORK,av); os.makedirs(d,exist_ok=True)
        for t in want:
            p=os.path.join(d,t)
            if not os.path.exists(p): open(p,"wb").write(get(f"{RAW}/{av}/Textures/{urllib.parse.quote(t)}"))
        # fbx
        fbx=os.path.join(d,f"{av}.fbx")
        if not os.path.exists(fbx): open(fbx,'wb').write(get(f"{RAW}/{av}/Export/{av}.fbx"))
        for t in want:
            im=Image.open(os.path.join(d,t))
            im.convert('RGB').resize((1024,1024), Image.LANCZOS).save(os.path.join(d,t.replace('.tga','.jpg')), quality=88)
        raw=os.path.join(d,"raw.glb")
        subprocess.run([FBX,"-b","-i",fbx,"-o",raw.replace('.glb',''),"--compute-normals","missing"],capture_output=True)
        if not os.path.exists(raw): print(av,"FBX2glTF FAIL"); continue
        fixed=os.path.join(d,"fixed.glb")
        r=subprocess.run(["node","/workspace/lib-build/avatar_fix.mjs",raw,fixed,d],capture_output=True,text=True)
        if not os.path.exists(fixed): print(av,"texture FAIL",r.stderr[-300:]); continue
        subprocess.run([GT,"optimize",fixed,final,"--compress","draco","--texture-compress","webp","--texture-size","1024"],capture_output=True)
        print(av,"ok", round(os.path.getsize(final)/1024), "KB")
    except Exception as e:
        print(av,"ERR",type(e).__name__,e)
