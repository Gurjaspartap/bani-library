import {readFileSync,writeFileSync,existsSync,renameSync,appendFileSync} from "node:fs";
import {setTimeout as wait} from "node:timers/promises";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const model="qwen3:8b";
const batchSize=12;
const books=read("lib/catalog.json").filter(b=>b.slug!=="jaap-sahib").sort((a,b)=>Number(b.slug==="rudra-avtar")-Number(a.slug==="rudra-avtar"));
const cache=new Map(), jobs=[];
const normalize=s=>s.trim().replace(/\s+/g," ");
for(const {slug,start,end} of books){
  const dir="public/banis/"+slug+"/", file=dir+"english.json";
  const data=existsSync(file)?read(file):{};
  for(const [line,translation] of Object.entries(data))cache.set(line,translation);
  const tracks=read(dir+"manifest.json").tracks.map(t=>read(dir+t.data).map(r=>r.text));
  const pages=Array.from({length:end-start+1},(_,i)=>read(dir+(start+i)+".json"));
  const lines=[...new Set([...tracks.map(t=>t.slice(0,batchSize)),...pages,...tracks].flat().map(normalize).filter(Boolean))];
  jobs.push({slug,file,data,lines});
}
const save=job=>{
  writeFileSync(job.file+".tmp",JSON.stringify(job.data));
  renameSync(job.file+".tmp",job.file);
};
const total=new Set(jobs.flatMap(j=>j.lines)).size;
console.log(model,total,"unique lines,",cache.size,"saved");
async function translate(slug,lines){
  const keys=lines.map((_,i)=>"englishMeaningOfEntireLine"+i);
  const input=lines.map((s,i)=>i+". "+s).join("\n");
  const body={model,stream:false,think:false,options:{temperature:0,num_ctx:4096,num_predict:1100},
    format:{type:"object",properties:Object.fromEntries(keys.map(k=>[k,{type:"string"}])),required:keys,additionalProperties:false},
    messages:[{role:"system",content:"Translate each line of Dasam Granth from Gurmukhi script (Braj, Punjabi or Persian) into clear concise English for a parallel reader. Preserve the precise sense, names, speaker, negation, metaphors and poetic fragments. Use neighboring lines as context only. Never combine or move content between keys. Translate headings and invocations. Keep metre names in Roman script. No commentary, numbering or original text. Use an empty string when genuinely unclear."},
      {role:"user",content:slug+"\n"+input+"\nGive the English meaning of each entire numbered line. Write natural English sentences. Do not transliterate. ਪਾਤਿਸਾਹੀ ੧੦ means the Tenth Guru. Preserve Kaal, Bhagauti and other names."}]};
  const res=await fetch("http://127.0.0.1:11434/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(240000)});
  if(!res.ok)throw Error("Ollama "+res.status);
  const result=JSON.parse((await res.json()).message.content);
  return keys.map(k=>typeof result[k]==="string"?result[k].replace(/[॥।|]+$/u,"").trim():"");
}
for(let offset=0;jobs.some(j=>offset<j.lines.length);offset+=batchSize){
  for(const job of jobs){
    if(existsSync("generated/pause-english"))process.exit(0);
    const slice=job.lines.slice(offset,offset+batchSize);
    if(!slice.length || slice.every(s=>job.data[s]))continue;
    const missing=slice.filter(s=>!cache.has(s));
    if(missing.length){
      let output;
      for(let attempt=1;!output;attempt++){
        try{output=await translate(job.slug,missing);}
        catch(e){console.error(new Date(),job.slug,e.message);await wait(Math.min(60000,attempt*5000));}
      }
      for(const [i,s] of missing.entries()){
        if(!output[i] || (s.split(" ").length>=7 && output[i].split(" ").length<4)){
          try{[output[i]]=await translate(job.slug,[s]);}catch{output[i]="";}
        }
        const value=output[i];
        if(/[a-z]/i.test(value)&&value.length<500&&!/[\u0a00-\u0a7f]|\|\||[॥।]/.test(value))cache.set(s,value);
        else appendFileSync("generated/english-review.jsonl",JSON.stringify([job.slug,s,value])+"\n");
      }
    }
    for(const s of slice)if(cache.has(s))job.data[s]=cache.get(s);
    save(job);
    console.log(cache.size,"of",total,job.slug,Object.keys(job.data).length);
  }
}
console.log("Finished",cache.size,"of",total);
