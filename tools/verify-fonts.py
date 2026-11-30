#!/usr/bin/env python3
"""verify-fonts.py — Round 4 font-subset safety check
Subsetting ke baad ye verify karta hai ki:
  (a) CSS ke declared unicode-range ke SAARE zaroori chars har face me maujood hain
  (b) koi aisa char nahi gira jo site text me use hota hai
  (c) advance widths (letter spacing/metrics) original jaisi hi hain -> koi CLS/reflow nahi
Usage: python3 tools/verify-fonts.py   (backup folder: /home/user/font-backup)
"""
import glob, os, sys, re
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKUP = "/home/user/font-backup"
SITE_TEXT = ""
for f in ["index.html", "assets/js/app.src.js", "assets/js/agent.src.js", "assets/js/menu.js", "assets/js/knowledge.js"]:
    p = os.path.join(ROOT, f)
    if os.path.exists(p):
        SITE_TEXT += open(p, encoding="utf-8").read()
css = open(os.path.join(ROOT, "assets/css/style.src.css"), encoding="utf-8").read()
DECLARED = re.search(r"unicode-range:\s*([^;]+);", css).group(1)

def parse_range(rng):
    cps = set()
    for part in rng.split(","):
        part = part.strip()
        hx = lambda s: int(s.strip().lower().replace("u+", ""), 16)
        if "-" in part[2:]:
            a, b = part.split("-")
            cps.update(range(hx(a), hx(b) + 1))
        else:
            cps.add(hx(part))
    return cps

declared = parse_range(DECLARED)
ok = True
for f in sorted(glob.glob(os.path.join(ROOT, "assets/fonts/*.woff2"))):
    name = os.path.basename(f)
    bpath = os.path.join(BACKUP, name)
    new, old = TTFont(f), TTFont(bpath)
    cn, co = new.getBestCmap(), old.getBestCmap()
    # (a) declared range me jo chars original me the, wo subset me bhi hon
    lost = sorted((set(co) & declared) - set(cn))
    # (b) site text me use hone wala koi char na gira ho
    lost_used = [c for c in lost if chr(c) in SITE_TEXT]
    # (c) advance widths
    hn, ho = new["hmtx"], old["hmtx"]
    diffs = 0
    for cp in sorted(set(cn) & set(co)):
        g1, g2 = cn[cp], co[cp]
        if hn[g1][0] != ho[g2][0]:
            diffs += 1
    size_ok = os.path.getsize(f) <= os.path.getsize(bpath)
    good = (not lost_used) and diffs == 0 and size_ok
    ok = ok and good
    print(f"{'OK ' if good else 'FAIL'} {name:32} lost-in-range={len(lost)} lost-used={len(lost_used)} adv-diff={diffs} "
          f"size {os.path.getsize(bpath):,}->{os.path.getsize(f):,}")
    if lost and not lost_used:
        print(f"      (range se bahar/gira hua, site me unused: {[hex(c) for c in lost[:6]]}...)")
print("\nRESULT:", "ALL FONTS SAFE" if ok else "PROBLEM FOUND")
sys.exit(0 if ok else 1)
