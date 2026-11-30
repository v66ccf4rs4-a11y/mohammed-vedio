"""Licensed media finder (Openverse, no API key) — music, SFX, images.

Only commercially usable licenses (CC0, PDM, CC BY, CC BY-SA) and only sources whose
download hosts are allowlisted in this environment (freesound CDN, Wikimedia, Flickr).
Every download is appended to <outdir>/CREDITS.md with title, creator, license and source URL.

Usage:
  python3 tools/find_media.py search audio "cinematic drone" [--n 8]
  python3 tools/find_media.py get audio <openverse-id> <outdir>
  python3 tools/find_media.py search image "desert dunes sunrise"
"""
import json, os, sys, time, urllib.parse, urllib.request

API = "https://api.openverse.org/v1"
SOURCES = {"audio": "freesound", "image": "wikimedia,flickr"}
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


def search(kind, q, n=8):
    qs = urllib.parse.urlencode({"q": q, "license": LICENSES, "source": SOURCES[kind], "page_size": n})
    res = call(f"{API}/{kind}/?{qs}")["results"]
    cache = _cache(); cache.update({r["id"]: r for r in res}); json.dump(cache, open(CACHE, "w"))
    return res


CACHE = os.path.join(os.path.dirname(__file__), ".media_cache.json")
def _cache():
    return json.load(open(CACHE)) if os.path.exists(CACHE) else {}


def get(kind, oid, outdir):
    r = _cache().get(oid) or call(f"{API}/{kind}/{oid}/")
    os.makedirs(outdir, exist_ok=True)
    ext = os.path.splitext(urllib.parse.urlparse(r["url"]).path)[1] or (".mp3" if kind == "audio" else ".jpg")
    name = f"{r['id'][:8]}_{''.join(c if c.isalnum() else '_' for c in r['title'])[:40]}{ext}"
    path = os.path.join(outdir, name)
    urllib.request.urlretrieve(r["url"], path)
    lic = f"CC {r['license'].upper()} {r.get('license_version') or ''}".strip()
    with open(os.path.join(outdir, "CREDITS.md"), "a") as f:
        f.write(f"- **{r['title']}** — {r.get('creator') or 'unknown'} — {lic} — {r['foreign_landing_url']} → `{name}`\n")
    print(path)
    return path


if __name__ == "__main__":
    cmd, kind = sys.argv[1], sys.argv[2]
    assert kind in SOURCES, "kind must be audio or image"
    if cmd == "search":
        n = int(sys.argv[sys.argv.index("--n") + 1]) if "--n" in sys.argv else 8
        for r in search(kind, sys.argv[3], n):
            dur = f"{(r.get('duration') or 0) / 1000:.0f}s" if kind == "audio" else f"{r.get('width')}x{r.get('height')}"
            print(f"{r['id']}\t{r['license']}\t{dur}\t{r['title'][:50]}\t{r.get('creator') or ''}")
    elif cmd == "get":
        get(kind, sys.argv[3], sys.argv[4])
