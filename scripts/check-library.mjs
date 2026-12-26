import assert from "node:assert/strict";
import {statSync,readFileSync} from "node:fs";
import {tokens} from "./alignment.mjs";
const read=path=>JSON.parse(readFileSync(path,"utf8"));
const seen=new Set(), missing=new Set();
let cues=0,positions=0;
for(const {slug} of read("lib/catalog.json")){
  const dir="public/banis/"+slug+"/";
  const item=read(dir+"manifest.json");
  const glossary=read(dir+"glossary.json");
  assert.equal(item.tracks.length,item.expected,slug);
  assert.equal(item.defined,Object.keys(glossary).length,slug);
  const gaps=read(dir+"missing.json");
  assert.equal(gaps.length+item.defined,item.total);
  gaps.forEach(w=>missing.add(w));
  for(const track of item.tracks){
    assert.ok(statSync("public/"+track.audio).size>1000);
    if(seen.has(track.audio)) continue;
    seen.add(track.audio);
    const lines=read(dir+(track.data||"lines.json"));
    const original=track.data?null:read(dir+"word-times-cs.json");
    let last=-1;
    for(const [i,line] of lines.entries()){
      if(line.start===null)continue;
      const key=slug+" "+track.audio+" "+i;
      const words=line.words??original[i];
      assert.ok(last<=line.start+.001 && line.start<line.end,key);
      last=line.end;
      const parts=line.text.split(/\s+/);
      const indices=parts.flatMap((w,j)=>(original?Object.hasOwn(glossary,w):tokens(w).length)?[j]:[]);
      if(!original)assert.deepEqual(indices,line.tokenIndexes,key);
      assert.equal(indices.length,words.length,key);
      assert.ok(words.every((v,j)=>Number.isInteger(v)&&v>=line.start*100-1&&v<=line.end*100+1&&(!j||v>=words[j-1])),key);
      cues++;positions+=words.length;
    }
    if(track.duration)assert.ok(Math.abs(last-track.duration)<.1,track.audio);
  }
}
console.log({recordings:seen.size,cues,positions,unresolved:missing.size});
