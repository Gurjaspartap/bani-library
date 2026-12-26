import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import assert from "node:assert/strict";
import {tokens} from "./alignment.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8").replace(/^\uFEFF/,""));
const files=readdirSync("scripts/reviews").filter(f=>f.endsWith(".json"));
const outputs=[];
for(const {slug,start,end} of read("lib/catalog.json").slice(1)){
  const dir="public/banis/"+slug+"/";
  const lines={},words={},sources=[];
  for(const file of files.filter(f=>(f==="rudra-words.json"?"rudra-avtar":f.slice(0,-5))===slug)){
    const review=read("scripts/reviews/"+file);
    assert(review.sources.length && review.sources.every(url=>new URL(url).protocol==="https:"),file);
    sources.push(...review.sources);
    for(const [field,dest] of [["lines",lines],["words",words]]){
      for(const [key,value] of Object.entries(review[field])){
        assert(!Object.hasOwn(dest,key) && typeof value==="string" && /[a-z]/i.test(value),file+" "+key);
        dest[key]=value;
      }
    }
  }
  if(sources.length){
    const corpus=new Set(read(dir+"manifest.json").tracks.flatMap(t=>read(dir+t.data).map(row=>row.text)));
    for(let i=start;i<=end;i++)for(const text of read(dir+i+".json"))corpus.add(text);
    const vocab=new Set([...corpus].flatMap(tokens));
    for(const key of Object.keys(lines))assert(corpus.has(key),slug+" unmatched line "+key);
    for(const key of Object.keys(words))assert(vocab.has(key),slug+" unmatched token "+key);
    console.log(slug,Object.keys(lines).length,"lines",Object.keys(words).length,"words");
  }
  const wordLines=slug==="rudra-avtar"?read(dir+"track-52.json").slice(0,40).map(row=>row.text):Object.keys(lines);
  const scoped=new Set(wordLines.flatMap(tokens));
  for(const key of Object.keys(words))assert(scoped.has(key),slug+" outside review "+key);
  outputs.push([dir+"study.json",{lines,words,wordLines,sources:[...new Set(sources)]}]);
}
for(const [file,data] of outputs)writeFileSync(file,JSON.stringify(data)+"\n");
