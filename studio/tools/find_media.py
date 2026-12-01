"""Licensed media finder (Openverse, no API key) — music, SFX, images.

Only commercially usable licenses (CC0, PDM, CC BY, CC BY-SA) and only sources whose
download hosts are allowlisted in this environment (freesound CDN, Wikimedia, Flickr).
Every download is appended to <outdir>/CREDITS.md with title, creator, license and source URL.

Usage:
  python3 tools/find_media.py search audio "cinematic drone" [--n 8]
  python3 tools/find_media.py get audio <openverse-id> <outdir>
  python3 tools/find_media.py search image "desert dunes sunrise"
  python3 tools/find_media.py search video "sahara dunes" [--n 20]      # Pixabay; key from $PIXABAY_API_KEY
  python3 tools/find_media.py get video <pixabay-id> <outdir>           # best rendition (prefers 4K)

Video: Pixabay Content License (commercial use, no attribution required; credited anyway).
The key is read from the PIXABAY_API_KEY environment variable only; never write it into files.
"""
import json, os, sys, time, urllib.parse, urllib.request

API = "https://api.openverse.org/v1"
SOURCES = {"audio": "freesound", "image": "wikimedia,flickr", "video": "pixabay"}
LICENSES = "cc0,pdm,by,by-sa"


def call(url, tries=6):
    for _ in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "studio-media-finder/1.0"}), timeout=40) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 30  # anonymous Openverse quota is small
            if wait > 120:  # daily quota spent: fail fast instead of hanging for hours
                raise SystemExit(f"Openverse daily quota exhausted (retry in {wait // 60} min). "
                                 "A free Openverse API key raises the limit (needs the user's approval).")
            print(f"throttled, waiting {wait}s", file=sys.stderr); time.sleep(wait)
    raise SystemExit("Openverse still throttling; try again later")


def fetch(url, path):
    """Download with an explicit User-Agent: Pixabay's CDN answers 403 to Python's default one."""
    req = urllib.request.Request(url, headers={"User-Agent": "studio-media-finder/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r, open(path, "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)
    return path


def pixabay(q, n=20):
    key = os.environ.get("PIXABAY_API_KEY")
    if not key:
        raise SystemExit("PIXABAY_API_KEY is not set in this session (add it in the environment settings)")
    qs = urllib.parse.urlencode({"key": key, "q": q, "per_page": max(3, min(n, 200)), "safesearch": "true"})
    res = [dict(h, id=f"px{h['id']}") for h in call(f"https://pixabay.com/api/videos/?{qs}")["hits"]
           if real(h) and sharp_enough(h)]
    cache = _cache(); cache.update({r["id"]: r for r in res}); json.dump(cache, open(CACHE, "w"))
    return res


# Real camera footage only (artistic standards): Pixabay also hosts AI-generated clips and animations.
NOT_REAL = ("ai generated", "ai-generated", "generative", "animation", "animated", "3d", "render", "cgi",
            "illustration", "motion graphics", "cartoon", "wallpaper", "abstract", "futuristic", "fantasy",
            "sci-fi", "cyborg", "robot", "digital art", "hologram",
            # French tags (Pixabay localises tags for lang=fr searches)
            "généré", "genere", "intelligence artificielle", "ia ", " ia,", "rendu", "illustration", "dessin anim",
            "fond d'écran", "numérique")


def real(h):
    tags = h.get("tags", "").lower()
    return not any(t in tags for t in NOT_REAL)


def sharp_enough(h):
    """Usable in a 1080x1920 frame without upscaling soft: portrait >= 1080x1920, or landscape >= 3840x2160
    (a 9:16 crop of 4K is 1215x2160; a crop of 1080p would need a 1.8x upscale)."""
    b = best(h)
    return (b["height"] >= 1920 and b["width"] >= 1080) if b["height"] > b["width"] else b["width"] >= 3840


def best(h):
    """Largest rendition: Pixabay gives large (often 4K) / medium / small / tiny."""
    v = [r for r in h["videos"].values() if r.get("url") and r.get("width")]
    return max(v, key=lambda r: r["width"] * r["height"])


def search(kind, q, n=8):
    if kind == "video":
        return pixabay(q, n)
    qs = urllib.parse.urlencode({"q": q, "license": LICENSES, "source": SOURCES[kind], "page_size": n})
    res = call(f"{API}/{kind}/?{qs}")["results"]
    cache = _cache(); cache.update({r["id"]: r for r in res}); json.dump(cache, open(CACHE, "w"))
    return res


CACHE = os.path.join(os.path.dirname(__file__), ".media_cache.json")
def _cache():
    return json.load(open(CACHE)) if os.path.exists(CACHE) else {}


def get(kind, oid, outdir):
    os.makedirs(outdir, exist_ok=True)
    if kind == "video":
        h = _cache().get(oid)
        if not h:
            raise SystemExit(f"{oid} not in cache: run `search video` first (Pixabay asks clients to cache results)")
        b = best(h); name = f"{oid}_{b['width']}x{b['height']}.mp4"; path = os.path.join(outdir, name)
        fetch(b["url"], path)
        with open(os.path.join(outdir, "CREDITS.md"), "a") as f:
            f.write(f"- **Pixabay video {oid[2:]}** ({h.get('tags', '')}) — {h.get('user')} — Pixabay Content License — "
                    f"{h.get('pageURL')} → `{name}`\n")
        print(path)
        return path
    r = _cache().get(oid) or call(f"{API}/{kind}/{oid}/")
    ext = os.path.splitext(urllib.parse.urlparse(r["url"]).path)[1] or (".mp3" if kind == "audio" else ".jpg")
    name = f"{r['id'][:8]}_{''.join(c if c.isalnum() else '_' for c in r['title'])[:40]}{ext}"
    path = os.path.join(outdir, name)
    fetch(r["url"], path)
    lic = f"CC {r['license'].upper()} {r.get('license_version') or ''}".strip()
    with open(os.path.join(outdir, "CREDITS.md"), "a") as f:
        f.write(f"- **{r['title']}** — {r.get('creator') or 'unknown'} — {lic} — {r['foreign_landing_url']} → `{name}`\n")
    print(path)
    return path


if __name__ == "__main__":
    cmd, kind = sys.argv[1], sys.argv[2]
    assert kind in SOURCES, "kind must be audio, image or video"
    if cmd == "search":
        n = int(sys.argv[sys.argv.index("--n") + 1]) if "--n" in sys.argv else 8
        for r in search(kind, sys.argv[3], n):
            if kind == "video":
                b = best(r); print(f"{r['id']}\t{b['width']}x{b['height']}\t{r['duration']}s\t{r['tags'][:60]}\t{r['user']}")
                continue
            dur = f"{(r.get('duration') or 0) / 1000:.0f}s" if kind == "audio" else f"{r.get('width')}x{r.get('height')}"
            print(f"{r['id']}\t{r['license']}\t{dur}\t{r['title'][:50]}\t{r.get('creator') or ''}")
    elif cmd == "get":
        get(kind, sys.argv[3], sys.argv[4])
