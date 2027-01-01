import json, os, sys, urllib.request, concurrent.futures, hashlib

OUT = "/workspace/lib-build/raw/polyhaven"
API = "https://api.polyhaven.com"

MODELS = [
 # living / seating
 "Sofa_01","sofa_02","sofa_03","ArmChair_01","modern_arm_chair_01","mid_century_lounge_chair",
 "dining_chair_02","Ottoman_01","CoffeeTable_01","modern_coffee_table_01","coffee_table_round_01",
 "dining_table","side_table_01","ClassicNightstand_01","modern_wooden_cabinet","Shelf_01",
 "drawer_cabinet","vintage_day_bed","Television_01",
 # lighting
 "modern_ceiling_lamp_01","caged_hanging_light","desk_lamp_arm_01","industrial_pipe_lamp","street_lamp_01",
 # plants
 "potted_plant_01","potted_plant_02","potted_plant_04","pachira_aquatica_01","calathea_orbifolia_01",
 "planter_box_01","jacaranda_tree","island_tree_01",
 # decor / fittings
 "hanging_picture_frame_01","ornate_mirror_01","ceramic_vase_01","decorative_book_set_01","wall_clock",
 "ceiling_fan","exterior_aircon_unit","electric_stove",
]

HDRIS = ["spruit_sunrise","venice_sunset","kloppenheim_06_puresky","dikhololo_night","autumn_field_puresky"]

def get(url, binary=False, timeout=90):
    req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0 (asset-library build)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read() if binary else r.read().decode()

def dl(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return "skip"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = get(url, binary=True)
    tmp = path + ".part"
    open(tmp,"wb").write(data)
    os.replace(tmp, path)
    return "ok"

def model_job(mid):
    log = []
    try:
        files = json.loads(get(f"{API}/files/{mid}"))
        g = files.get("gltf", {}).get("1k", {})
        if not g:
            return (mid, "no-1k-gltf")
        main = g.get("gltf") or {}
        url = main.get("url")
        if not url:
            return (mid, "no-url")
        name = url.rsplit("/",1)[-1]
        base = os.path.join(OUT, mid)
        dl(url, os.path.join(base, name))
        inc = (main.get("include") if isinstance(main, dict) else None) or g.get("include") or {}
        for rel, meta in inc.items():
            dl(meta["url"], os.path.join(base, rel))
        return (mid, "ok")
    except Exception as e:
        return (mid, f"ERR {type(e).__name__} {e}")

def hdri_job(hid):
    try:
        files = json.loads(get(f"{API}/files/{hid}"))
        for res in ("1k","2k"):
            h = (files.get("hdri",{}) or {}).get(res,{}).get("hdr",{})
            if h.get("url"):
                dl(h["url"], os.path.join(OUT,"hdri",hid,f"{hid}_{res}.hdr"))
        return (hid,"ok")
    except Exception as e:
        return (hid, f"ERR {type(e).__name__} {e}")

jobs = [("model",m) for m in MODELS] + [("hdri",h) for h in HDRIS]
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
    futs = [ex.submit(model_job if k=="model" else hdri_job, v) for k,v in jobs]
    for f in concurrent.futures.as_completed(futs):
        k,v = f.result(); print(k, v, flush=True)
