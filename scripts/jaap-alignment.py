"""Measure word starts for the Gurmat Veechar Jaap Sahib recording."""
from pathlib import Path
import runpy, sys, json, itertools
import numpy as np
worker = runpy.run_path("scripts/force-align.py")
path = Path(sys.argv[1])
scores = worker["acoustic"](path)
print("Seconds", len(scores)/50)
labels = worker["bundle"].get_labels()
for p in range(0,800,10):
    print("FRAME",p/50,"".join(labels[x] for x,_ in itertools.groupby(scores[p:p+10].argmax(1)) if x))
words="vaahgur ji kaa khaalsaa vaahgur ji kii phatai ekoamkaar satagur prasaad srii mukhabaak paatisaahii dasanii chapai chanda tau prasaad cakra cihan ar baran jaati ar paamt nahini jaha ruup ramg ar rekh pekh kou kaha na sakata kahe".split()
times,conf=worker["match"](scores,"".join(words))
n=0
for w in words:
    print("WORD",w,times[n]/50,times[n+len(w)-1]/50)
    n+=len(w)
