#!/usr/bin/env python3
# client du pilote, délai long : cc.py evalf fichier.js | cc.py eval "<js>"
import json, sys, os, urllib.request
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from c import PRE
def post(path, data):
    r = urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:9400" + path, data=json.dumps(data).encode(), method="POST"), timeout=900)
    return json.loads(r.read())
a = sys.argv[1:]
js = open(a[1], encoding="utf-8").read() if a[0] == "evalf" else a[1]
print(json.dumps(post("/eval", {"expr": PRE + js}), ensure_ascii=False))
