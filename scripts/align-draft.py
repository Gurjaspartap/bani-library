"""Run the existing forced aligner against one isolated draft, without network access."""
import json, runpy, sys
from pathlib import Path

engine = runpy.run_path("scripts/force-align.py")
torch = engine["torch"]
device = torch.cuda.get_device_name() if torch.cuda.is_available() else "CPU"
weights = Path(torch.hub.get_dir()) / "checkpoints" / "model.pt"
if not weights.is_file():
    raise SystemExit("Cache the MMS_FA model before offline processing.")
folder = Path(sys.argv[1])
rows = json.loads((folder/"input.json").read_text(encoding="utf-8-sig"))
scores = engine["acoustic"](folder/"audio.mp3",folder/"scores.npy")
duration = float(sys.argv[2])
if abs(len(scores)/50-duration)>1:
    raise SystemExit("Unexpected audio duration")
quality = engine["align_rows"](rows,scores,duration)
(folder/"result.json").write_text(json.dumps({"rows":rows,"quality":quality},ensure_ascii=False),encoding="utf8")
print(device, "alignment score",round(quality,3))
