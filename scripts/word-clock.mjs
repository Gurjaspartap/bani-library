// These are reading estimates, not speech recognition. Use pauses near
// expected boundaries and retain the original anchors wherever available.
import {tokens} from "./alignment.mjs";
const weight=w=>Math.max(1,w.replace(/[^ਅ-ਹਖ਼-ਫ਼]/gu,"").length);
function snap(levels,t,radius) {
  const mid=Math.round(t*50);
  let best=mid,score=0;
  for(let j=mid-radius;j<=mid+radius;j++){
    const value=levels[j+1]+levels[j]-levels[j-2]-levels[j-3]-Math.abs(j-mid)*30/radius;
    if(value>score){score=value;best=j;}
  }
  return best/50;
}
export function timeline(lines,levels,offset=0,anchors=null) {
  const duration=levels.length/50;
  const weights=lines.map(l=>tokens(l.text).reduce((n,w)=>n+weight(w),2));
  const bounds={0:offset,...anchors,[lines.length]:duration};
  const keys=Object.keys(bounds).map(Number);
  let scale=0;
  let t=offset;
  const starts=lines.map((line,i)=>{
    if(i in bounds){
      const next=keys[keys.indexOf(i)+1];
      t=bounds[i];
      scale=(bounds[next]-t)/weights.slice(i,next).reduce((n,w)=>n+w,0);
    }
    const start=line.start??bounds[i]??snap(levels,t,Math.min(36,Math.floor(Math.min(weights[i-1],weights[i])*scale*18)));
    t+=weights[i]*scale;
    return start;
  });
  return lines.map((line,i)=>{
    const start=starts[i],end=line.end??starts[i+1]??duration;
    const list=tokens(line.text);
    const unit=(end-start)/list.reduce((n,w)=>n+weight(w),0);
    let t=start;
    const words=list.map((word,j)=>{
      const at=j?snap(levels,t,Math.min(5,Math.floor(unit*16))):t;
      t+=weight(word)*unit;
      return Math.round(at*100);
    });
    if(!(end>start)||words.some((v,j)=>v<words[j-1]||v>=end*100+1))throw Error("Invalid cue "+i);
    const tokenIndexes=line.text.split(/\s+/).flatMap((w,j)=>tokens(w).length?[j]:[]);
    return {text:line.text,start,end,words,tokenIndexes};
  });
}
