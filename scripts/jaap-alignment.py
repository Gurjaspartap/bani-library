"""Measure word starts for the Gurmat Veechar Jaap Sahib recording."""
from pathlib import Path
import runpy, sys, json, itertools
import numpy as np
worker = runpy.run_path("scripts/force-align.py")
path = Path(sys.argv[1])
scores = worker["acoustic"](path)
print("Seconds", len(scores)/50)
assert 1120 < len(scores)/50 < 1135
labels = worker["bundle"].get_labels()
def decode(a,b):
    return "".join(labels[x] for x,_ in itertools.groupby(scores[a:b].argmax(1)) if x)
print("Opening", decode(0, 2000))
print("Closing", decode(len(scores)-1500, len(scores)))
rows = worker["read"]("public/jaap-lines.json")
glossary = worker["read"]("public/jaap-glossary.json")
chars = ""
groups = []
for row in rows:
    g = []
    for word in row["text"].replace("ਹੈਂ॥੧੭੯॥","ਹੈਂ ॥੧੭੯॥").split():
        if word in glossary:
            g.append(len(chars))
            chars += "dasaviim" if word == "੧੦" else worker["spell"](word)
    groups.append(g)
times,conf = worker["match"](scores,chars)
print("Match", (conf>-3).mean())
for i,g in enumerate(groups):
    n = groups[i+1][0] if i+1<len(rows) else len(chars)
    a,b = times[g[0]],times[n-1]
    quality = round(float((conf[g[0]:n]>-3).mean()),2)
    if i<12 or i>802 or quality<.55 or (b-a)<16 or (b-a)>320:
        print("Review",i+1,quality,a/50,b/50,chars[g[0]:n],decode(max(0,a-5),b+6))
    if i%40==0:
        print("CUES", i, json.dumps([[int(times[k])*2 for k in group] for group in groups[i:i+40]]))
