import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const read = file => JSON.parse(readFileSync(file, "utf8"));
const catalog = read("lib/catalog.json");
function save(slug, starts, duration) {
  const {start,end} = catalog.find(item=>item.slug===slug);
  const dir = "public/banis/"+slug;
  const text = Array.from({length:end-start+1},(_,i)=>read(dir+"/"+(start+i)+".json")).flat();
  const rows = starts.map((time,i)=>({text:text[i],start:time,end:starts.slice(i+1).find(v=>v!==null)??duration})).filter(row=>row.start!==null);
  if(rows.some(row=>!row.text || !(row.end>row.start))) throw Error(slug);
  writeFileSync(dir+"/timings.json",JSON.stringify(rows,null,2));
}

// Seconds measured from Kabaal Singh's Hazoor Sahib recordings.
save("khalsa-mahima",[.73,2.3,2.91,4.29,8.52,12.58,16.65,21.53,25.56,29.47,33.4,38.23,42.42,46.47,50.88,54.8,55.98,59.61],63.84);
save("zafarnama",[.68,3.56,6.48,7.89,11.32,13.96,16.72,19.06,22.12,24.37,26.9,29.94,32.95,35.39,38.6,41.58,44.57,47.06,49.71,52.48,54.86,57.33,60.58,63,65.85,69.14,72.29,75.35],79.77);

const slug="chandi-di-vaar";
const lines=Array.from({length:15},(_,i)=>read("public/banis/"+slug+"/"+(244+i)+".json")).flat();
const pcm=execFileSync(process.env.FFMPEG || "ffmpeg",["-v","error","-i","public/"+slug+".mp3","-ar","8000","-ac","1","-f","s16le","-"],{maxBuffer:32e6});
// Mean absolute amplitude in 20 ms windows.
const level=Array.from({length:Math.floor(pcm.length/320)},(_,i)=>{
  let sum=0;
  for(let j=0;j<320;j+=2) sum+=Math.abs(pcm.readInt16LE(i*320+j));
  return Math.log(1+sum/160);
});
const anchors={1:.7,2:3.56,3:5.94,4:8.25,6:10.22,7:14.22,8:18.25,9:21.82,10:25.57,11:29.14,12:32,
 31:101.96,64:204.46,98:300.34,134:400.08,177:523.32,206:603.8,241:700.26,273:800.27,274:803.68,
 307:899.5,308:903.52,309:907.2,310:910.8,311:914.44,334:983.5,335:986.64,351:1037.54,352:1040.52,353:1043.37,354:1046.37,355:1049.12,356:1052.55};
const starts=Array(356).fill(null);
const keys=Object.keys(anchors).map(Number);
for(let k=1;k<keys.length;k++){
  const a=keys[k-1], b=keys[k];
  starts[a]=anchors[a];
  if(b-a<=1 || a===4) continue;
  // Minimize duration error and prefer onsets following a quiet interval.
  const weights=lines.slice(a,b).map(t=>Math.max(6,t.replace(/[^ਅ-ਹੜ]/gu,"").length)+(/॥[੦-੯]+॥/.test(t)?5:0));
  const scale=(anchors[b]-anchors[a])/weights.reduce((x,y)=>x+y);
  let states=[{t:anchors[a],cost:0,path:[]}];
  let expected=anchors[a];
  for(const w of weights){
    expected+=w*scale;
    const next=[];
    for(let n=Math.round(expected*50)-100;n<=Math.round(expected*50)+100;n++){
      const t=n/50;
      const onset=level[n]+level[n+1]-level[n-3]-level[n-5];
      let best=null, cost=Infinity;
      for(const state of states){
        const diff=t-state.t;
        if(diff<.48) continue;
        const score=state.cost+((diff-w*scale)/.62)**2;
        if(score<cost){cost=score;best=state;}
      }
      if(best) next.push({t,cost:cost+.4*(t-expected)**2-.62*onset,path:[...best.path,t]});
    }
    states=next;
  }
  const result=states.find(s=>Math.abs(s.t-anchors[b])<.011);
  starts.splice(a+1,b-a-1,...result.path.slice(0,-1));
}
save(slug,starts,1052.55);

