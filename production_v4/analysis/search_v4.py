"""Stage 04: Pixabay search per semantic phrase (video_type=film), cached, throttled.
Key comes from the PIXABAY_API_KEY environment variable only; it is never printed or written.
Filters: real footage (rejects AI/animation tags in EN and FR) and usable resolution for a sharp 9:16 frame.
Writes candidates/<id>/thumbs + sheet, analysis/candidates.json.
"""
import hashlib, json, os, subprocess, sys, time
from pathlib import Path

import requests

sys.path.insert(0, "/home/user/mohammed-vedio/studio/tools")
import find_media as fm  # real() and sharp_enough() filters, fetch() with User-Agent

ROOT = Path("/home/user/mohammed-vedio/production_v4")
API_KEY = os.environ["PIXABAY_API_KEY"]
CACHE = ROOT / "analysis/search_cache"; CACHE.mkdir(parents=True, exist_ok=True)
_last = [0.0]


def search_videos(query, page=1, lang="en"):
    params = {"q": query, "lang": lang, "video_type": "film", "safesearch": "true", "per_page": 30, "page": page}
    cache_file = CACHE / f"{hashlib.sha256(json.dumps(params, sort_keys=True).encode()).hexdigest()}.json"
    if cache_file.exists():
        return json.loads(cache_file.read_text())
    wait = 0.7 - (time.time() - _last[0])  # <= ~85 requests/minute, under Pixabay's 100/min
    if wait > 0: time.sleep(wait)
    r = requests.get("https://pixabay.com/api/videos/", params={**params, "key": API_KEY}, timeout=45)
    _last[0] = time.time()
    if r.status_code == 429:  # do not hammer: one polite pause, then give up on this query
        time.sleep(60)
        r = requests.get("https://pixabay.com/api/videos/", params={**params, "key": API_KEY}, timeout=45)
        if r.status_code == 429:
            print(f"  429 on '{query}', skipped", file=sys.stderr); return {"hits": []}
    r.raise_for_status()
    result = r.json()
    cache_file.write_text(json.dumps(result, ensure_ascii=False))
    return result


def main():
    sem = json.load(open(ROOT / "analysis/semantic_map.json"))["phrases"]
    extra = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}  # {"9": [["en","query"],...]} for re-searches
    allc = json.load(open(ROOT / "analysis/candidates.json")) if (ROOT / "analysis/candidates.json").exists() else {}
    cache = fm._cache()
    for p in sem:
        pid = str(p["id"])
        if extra and pid not in extra: continue
        qs = extra.get(pid) or [("en", q) for q in p["search_queries_en"]] + [("fr", q) for q in p["search_queries_fr"]]
        found = {c["id"]: c for c in allc.get(pid, [])}
        for lang, q in qs:
            for h in search_videos(q, lang=lang)["hits"][:12]:
                k = f"px{h['id']}"
                if k in found or not (fm.real(h) and fm.sharp_enough(h)): continue
                b = fm.best(h); cache[k] = dict(h, id=k)
                found[k] = {"id": k, "query": f"{lang}:{q}", "res": f"{b['width']}x{b['height']}", "dur": h["duration"],
                            "user": h["user"], "page": h["pageURL"], "tags": h["tags"]}
        allc[pid] = list(found.values())
        d = ROOT / f"candidates/{int(pid):02d}"; d.mkdir(parents=True, exist_ok=True); args = []
        for c in allc[pid][:32]:
            tp = d / f"{c['id']}.jpg"
            if not tp.exists(): fm.fetch(cache[c["id"]]["videos"]["medium"]["thumbnail"], str(tp))
            args += ["-label", f"{c['id']} {c['dur']}s", str(tp)]
        if args:
            subprocess.run(["montage", *args, "-tile", "8x", "-geometry", "180x112+2+2", "-pointsize", "10", "-background", "#161616",
                            "-fill", "#ddd", "-title", f"{pid}: {p['visual_concept'][:70]}", str(ROOT / f"candidates/sheet_{int(pid):02d}.jpg")], check=True)
        print(f"{pid:>2} {len(allc[pid]):3d} candidates  {p['arabic_text']}")
    json.dump(allc, open(ROOT / "analysis/candidates.json", "w"), ensure_ascii=False, indent=1)
    json.dump(cache, open(fm.CACHE, "w"))


if __name__ == "__main__":
    main()
