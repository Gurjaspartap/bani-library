import {readFileSync,writeFileSync,existsSync,renameSync,mkdirSync} from "node:fs";
import {tokens} from "./alignment.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
mkdirSync("generated",{recursive:true});
const file="generated/ai-drafts.json";
const draft=existsSync(file)?read(file):{};
const counts=new Map(), examples=new Map();
for(const {slug,start,end} of read("lib/catalog.json").slice(1)){
  const missing=new Set(read("public/banis/"+slug+"/missing.json"));
  for(let p=start;p<=end;p++) for(const line of read(`public/banis/${slug}/${p}.json`)){
    for(const word of tokens(line)){
      if(!missing.has(word) || word in draft || !/[ਅ-ਹਖ਼-ਫ਼]/u.test(word))continue;
      counts.set(word,(counts.get(word)||0)+1);
      if(!examples.has(word))examples.set(word,line);
    }
  }
}
const queue=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a));
console.log(queue.length,"pending");
for(let i=0;i<queue.length;i+=24){
  if(existsSync("generated/pause-glossary"))break;
  const batch=queue.slice(i,i+24);
  const props=Object.fromEntries(batch.map((_,j)=>["w"+j,{type:"string"}]));
  const response=await fetch("http://127.0.0.1:11434/api/chat",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({model:"qwen3:8b",stream:false,think:false,options:{temperature:0,num_ctx:4096,num_predict:950},
      format:{type:"object",properties:props,required:Object.keys(props),additionalProperties:false},
      messages:[{role:"system",content:"Gloss individual Gurmukhi words from Dasam Granth (Braj, Punjabi, Persian) for English readers. Each input is [id,word,example line]. Return only the short English sense of that word, 1-5 words, under its id. Never translate the entire line. Avoid sound-alike English words. For instance ਰਨ in battle scenes means battlefield, not run. ਸਵੈਯਾ is a poetic metre. Preserve proper names. Return ? when uncertain."},
      {role:"user",content:JSON.stringify(batch.map((w,j)=>["w"+j,w,examples.get(w)]))}]})
  });
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  let result;
  try { result=JSON.parse(data.message.content); }
  catch {console.warn("Incomplete response. Skipping batch",i);continue;}
  batch.forEach((w,j)=>{
    const gloss=result["w"+j]?.trim();
    draft[w]={line:examples.get(w),meaning:gloss && /^[a-zA-Z][a-zA-Z ',.()/-]{0,56}$/.test(gloss) && !/unknown|uncertain|not sure/i.test(gloss)?gloss:null};
  });
  writeFileSync(file+".tmp",JSON.stringify(draft,null,2));
  renameSync(file+".tmp",file);
  console.log(i+batch.length,"of",queue.length);
  if(i+batch.length>=Number(process.argv[2])) break;
}
