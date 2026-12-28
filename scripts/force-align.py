"""Align local non-Jaap recitations using MMS_FA. Run from the repository root."""
import json, sys, subprocess, re, functools, os, traceback
from pathlib import Path
sys.path.insert(0, str(Path("generated/phonetics").resolve()))
import numpy as np
import torch, torchaudio, uroman

work=Path("generated/alignment")
work.mkdir(parents=True,exist_ok=True)
read=lambda p: json.loads(Path(p).read_text(encoding="utf8"))
roman=uroman.Uroman()
bundle=torchaudio.pipelines.MMS_FA
labels=bundle.get_dict()
torch.set_num_threads(4)
model=None

# Zero-based source rows checked against the local recordings. These changes
# affect the listening transcript only, never the numbered reading pages.
omissions={5:[0,2],7:[],9:[0,2,4],11:[1],13:[],14:[0],16:[0,2,5],17:[],20:[0,2],
           37:[0,3],52:[0,2],55:[0,2],56:[0,3,4,5,6,7],57:[],58:[0],62:[],82:[0]}
# Recitation variants heard in the opening samples, indexed before omissions.
variants={
    11:{0:"ੴ"},
    13:{0:"ੴ ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫਤਹਿ ॥",2:"ਵਾਰ ਸ੍ਰੀ ਭਗਉਤੀ ਜੀ ਕੀ ॥"},
    16:{1:"ੴ ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫਤਹਿ ॥",3:"ਅਥ ਚਉਬੀਸ ਅਉਤਾਰ ॥"},
    17:{0:"ੴ"}, 55:{3:"ਰਾਮਕਲੀ ਪਾਤਸਾਹੀ ੧੦ ॥"},
    56:{2:"ਸ੍ਰੀ ਮੁਖਵਾਕ ਸਵੈਯਾ ਪਾਤਸਾਹੀ ੧੦ ॥"},
    57:{0:"ੴ"}, 58:{1:"ੴ ਸ੍ਰੀ ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫਤਹਿ ॥"},
    62:{0:"ੴ ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫਤਹਿ ॥"},82:{1:"ਵਾਹਗੁਰੂ ਜੀ ਕੀ ਫ਼ਤਹ ॥"}
}
def transcript(rows,number):
    order=list(range(len(rows)))
    for i,text in variants.get(number,{}).items():
        rows[i]["text"]=text
        rows[i]["tokenIndexes"]=[j for j,w in enumerate(text.split()) if w!="॥"]
    if number==7:
        order[2:4]=[3,2]
    if number==52:
        assert rows[26]["text"].startswith("ਅਬ ਕਹੋ") and "੬॥" in rows[48]["text"]
        order[:55]=[0,1,2,3,4,26,5,27,*range(6,26),48,50,52,54,*range(28,48),49,51,53]
    if number==16:
        order[3:5]=[4,3]
    assert sorted(order)==list(range(len(rows)))
    spoken=[rows[i] for i in order if i not in omissions.get(number,[])]
    if number==82:
        spoken.insert(1,dict(text="ਹਿਕਾਇਤ ਦੂਸਰੀ ਚਲੀ ॥",tokenIndexes=[0,1,2],start=2.4))
    return spoken

@functools.cache
def spell(word):
    if word=="ੴ": return "ikonkar"
    return re.sub("[^a-z]", "", roman.romanize_string(word,lcode="pan").lower())

@torch.inference_mode()
def acoustic(path,cache=None):
    global model
    cache=cache or work/(path.stem+".npy")
    if cache.exists(): return np.load(cache)
    if model is None:
        model=bundle.get_model(with_star=False).eval()
        if torch.cuda.is_available(): model=model.half().cuda()
    param=next(model.parameters())
    raw=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-protocol_whitelist","file,pipe","-i",str(path),"-ac","1","-ar","16000","-f","s16le","-"])
    audio=np.frombuffer(raw,dtype="<i2")
    out=[]
    # Twenty seconds of central audio with two seconds of overlapping context.
    for pos in range(0,len(audio),320000):
        start=max(0,pos-32000)
        x=torch.from_numpy(audio[start:pos+352000].astype("float32")/32768).to(param)
        scores=model(x[None])[0][0].float().cpu().numpy()
        skip=(pos-start)//320
        out.append(scores[skip:skip+1000])
    scores=np.concatenate(out)
    if not np.isfinite(scores).all(): raise ValueError("nonfinite scores")
    np.save(cache,scores)
    return scores

def match(scores,chars):
    # Monotone trellis. Stay on a blank/repeated sound or consume one letter.
    ids=np.array([0]+[labels[c] for c in chars],dtype=np.int32)
    n=len(ids)
    width=min(2048,n)
    trace=np.zeros((len(scores),(width+7)//8),np.uint8)
    starts=np.zeros(len(scores),np.int32)
    cost=np.full(n,-np.inf,np.float32)
    cost[0]=0
    left=0
    for i,row in enumerate(scores):
        left=max(left,n-(len(scores)-i)-1)
        left=min(left,n-width)
        starts[i]=left
        sl=slice(left,left+width)
        values=cost[sl]
        emit=row[ids[sl]]
        advance=np.empty_like(values)
        advance[0]=-np.inf
        advance[1:]=values[:-1]
        advance+=np.maximum(emit,-9)
        values+=np.maximum(emit,row[0])
        trace[i]=np.packbits(advance>values)
        np.maximum(values,advance,out=values)
        if i%50==0:
            left=min(n-width,left+max(0,int(values.argmax())-width//2))
    if not np.isfinite(cost[-1]): raise ValueError("unreachable transcript")
    times=np.empty(n-1,int)
    j=n-1
    for i in range(len(scores)-1,-1,-1):
        k=j-starts[i]
        if trace[i,k//8] & (128>>(k%8)):
            j-=1
            times[j]=i
            if not j: break
    if j: raise ValueError("incomplete path")
    return times, scores[times,ids[1:]]

def run(folder,track):
    dest=folder/track["data"]
    saved=work/folder.name/dest.name
    backup=saved.with_suffix(".original.json")
    if saved.exists() and dest.read_bytes()==saved.read_bytes() and "--openings" not in sys.argv: return
    print("Processing",folder.name,dest.name,flush=True)
    rows=transcript(read(backup if backup.exists() else dest),track["id"])
    scores=acoustic(Path("public")/track["audio"])
    if abs(len(scores)/50-track["duration"])>1: raise ValueError("duration mismatch")
    old=np.array([r["start"] for r in rows])
    quality=align_rows(rows,scores,track["duration"],track["id"])
    error=np.abs(old-[r["start"] for r in rows])
    print(folder.name,dest.name,"matched",round(quality,3),"shift",np.percentile(error,[50,95,100]),flush=True)
    saved.parent.mkdir(exist_ok=True)
    saved.write_text(json.dumps(rows,ensure_ascii=False),encoding="utf8")
    if quality<0.67 or any(r["start"]>=r["end"] or r["words"][-1]>r["end"]*100+1 for r in rows):
        print("Review required",dest,flush=True)
        return
    if "--apply" in sys.argv:
        if not backup.exists(): backup.write_bytes(dest.read_bytes())
        tmp=dest.with_suffix(".tmp")
        tmp.write_bytes(saved.read_bytes())
        os.replace(tmp,dest)
        print("Applied",dest,flush=True)

def align_rows(rows,scores,duration,track_id=None):
    chars=""
    groups=[]
    for row in rows:
        tokens=row["text"].split()
        offsets=[]
        for j in row["tokenIndexes"]:
            offsets.append(len(chars))
            chars+=spell(tokens[j]) or "a"
        groups.append(offsets)
    if not chars or len(chars)>=len(scores): raise ValueError("Check the recording and transcript lengths")
    times,confidence=match(scores,chars)
    for row,offsets in zip(rows,groups):
        if not offsets: raise ValueError("empty line")
        row["words"]=[int(times[j])*2 for j in offsets]
        row["start"]=row["words"][0]/100
    # The gap before this recitation confuses the first consonant.
    if track_id==0 and rows[0]["words"][1]>642:
        rows[0]["start"]=6.42
        rows[0]["words"][0]=642
    for i,row in enumerate(rows):
        row["end"]=rows[i+1]["start"] if i+1<len(rows) else duration
    return float(np.mean(confidence>-3))

if __name__ == "__main__":
    jobs=[]
    for item in read("lib/catalog.json"):
        if item["slug"]=="jaap-sahib": continue
        folder=Path("public/banis")/item["slug"]
        for track in read(folder/"manifest.json")["tracks"]:
            jobs.append((folder,track))
    for folder,track in sorted(jobs,key=lambda pair:pair[1]["duration"]):
        if "--track" in sys.argv and track["id"]!=int(sys.argv[sys.argv.index("--track")+1]): continue
        if "--openings" in sys.argv and track["id"] not in omissions: continue
        if "--openings" in sys.argv and not (work/folder.name/track["data"]).exists():
            print("Waiting for initial alignment",track["data"],flush=True)
            continue
        if "--test" in sys.argv and folder.name not in ["khalsa-mahima","zafarnama","chandi-di-vaar"]: continue
        try: run(folder,track)
        except Exception:
            print(folder,track["data"],flush=True)
            traceback.print_exc()
    print("Finished",flush=True)
