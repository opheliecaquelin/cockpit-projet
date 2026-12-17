#!/usr/bin/env python3
# Usage : prises.py lot.json [nom…] → pour chaque entrée : {nom, js, sel?, marge?, vp?}
import json, sys, os, urllib.request
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, ".."))
from c import PRE
def post(path, data):
    r = urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:9400" + path, data=json.dumps(data).encode(), method="POST"), timeout=300)
    return json.loads(r.read())
ANNOT = open(os.path.join(H, "..", "annot.js"), encoding="utf-8").read().replace('return "annot ok";', "")
AIDES = open(os.path.join(H, "aides.js"), encoding="utf-8").read()
seuls = set(sys.argv[2:])
for s in json.load(open(sys.argv[1], encoding="utf-8")):
    if seuls and s["nom"] not in seuls: continue
    post("/viewport", {"w": s.get("vp", [1280, 800])[0], "h": s.get("vp", [1280, 800])[1]})
    r = post("/eval", {"expr": PRE + ANNOT + AIDES + "\n" + s.get("js", "") + "\nawait w(300); return typeof R !== 'undefined' ? R : null;"})
    if r.get("erreur"): print(s["nom"], "ERREUR", r["erreur"][:300]); post("/eval", {"expr": "document.querySelectorAll('.ann-box, .ann-num').forEach(e => e.remove()); return 1"}); continue
    q = {"nom": s["nom"]}
    if s.get("sel"): q["selecteur"] = s["sel"]; q["marge"] = s.get("marge", 12)
    out = post("/shot", q)
    print(s["nom"], "manquants:", r.get("valeur"), out.get("erreur", ""))
    post("/eval", {"expr": "document.querySelectorAll('.ann-box, .ann-num').forEach(e => e.remove()); if (window.__apres) { window.__apres(); window.__apres = null; } return 1"})
