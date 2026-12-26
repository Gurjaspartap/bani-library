import { NextRequest } from "next/server";
import {existsSync,readFileSync,writeFileSync,renameSync,readdirSync,mkdirSync,lstatSync,copyFileSync} from "node:fs";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import catalog from "@/lib/catalog.json";
import type {Asset,Folder} from "@/lib/manage";

const read=(file:string)=>JSON.parse(readFileSync(file,"utf8"));
const root=process.cwd();
const allowed=/^[\p{L}\p{M}\p{N}_ -]{1,100}\.(json|txt|mp3|m4a|wav|ogg)$/u;
const media=/\.(mp3|m4a|wav|ogg)$/;
function check(ok:unknown,message:string):asserts ok {
  if(!ok)throw new Error(message);
}
function safe(dir:string,name:string){
  const path=join(dir,name);
  if(existsSync(path))check(!lstatSync(path).isSymbolicLink(),"Links cannot be edited.");
  return path;
}
function put(path:string,bytes:Buffer|string){
  const tmp=path+"."+randomUUID()+".tmp";
  writeFileSync(tmp,bytes,{flag:"wx"});
  renameSync(tmp,path);
}
function json(path:string,value:unknown){put(path,JSON.stringify(value)+"\n");}
function validate(name:string,bytes:Buffer,dir:string){
  check(bytes.length,"Empty file.");
  if(!name.endsWith(".json"))return;
  const data=JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/,""));
  const strings=(s:unknown)=>typeof s==="string"&&s.trim().length>0;
  if(name==="glossary.json"){
    check(data && typeof data==="object" && !Array.isArray(data) &&
      Object.entries(data).every(([k,v])=>strings(k)&&strings(v)),"Each word needs a meaning.");
  }
  if(/^\d+\.json$/.test(name))check(Array.isArray(data)&&data.length&&data.every(strings),"Expected a list of text lines.");
  if(name==="word-times-cs.json"||name==="lines.json"||/^track-\d+\.json$/.test(name)||name==="timings.json"){
    const lines=name==="word-times-cs.json"?read(join(dir,"lines.json")):data;
    const times=name==="word-times-cs.json"?data:name==="lines.json"?read(join(dir,"word-times-cs.json")):null;
    check(Array.isArray(lines)&&lines.length&&(!times||Array.isArray(times)&&times.length===lines.length),"Line count must match the recording.");
    let previous=-1;
    for(const [i,l] of lines.entries()){
      const msg="Check text and timing on line "+(i+1);
      check(strings(l.text),msg);
      if(l.start===null && times && i<3)continue;
      check(Number.isFinite(l.start)&&l.start>=0&&l.start>=previous-.001&&Number.isFinite(l.end)&&l.end>l.start,msg);
      previous=l.end;
      if(name==="timings.json")continue;
      const words=times?times[i]:l.words;
      const parts=l.text.split(/\s+/);
      const indices=times?parts.flatMap((w:string,j:number)=>Object.hasOwn(readSeed(),w)?[j]:[]):l.tokenIndexes;
      check(Array.isArray(words)&&Array.isArray(indices)&&words.length===indices.length&&
        indices.every((j:number,k:number)=>Number.isInteger(j)&&j>=0&&j<parts.length&&(!k||j>indices[k-1]))&&
        words.every((t:number,k:number)=>Number.isInteger(t)&&t>=l.start*100-1&&t<=l.end*100+1&&(!k||t>=words[k-1])),msg);
    }
  }
}
let seed:Record<string,string>;
function readSeed(){return seed??=read(join(root,"public","jaap-glossary.json"));}

async function manage(req:NextRequest){
  const host=req.headers.get("host");
  if(process.env.NODE_ENV!=="development" || !host || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
    req.headers.get("x-bani-editor")!=="local" || (req.method!=="GET" && req.headers.get("origin")!=="http://"+host))
    return new Response(null,{status:403});
  try{
    const params=req.nextUrl.searchParams;
    const slug=params.get("slug")||"";
    check(catalog.some(b=>b.slug===slug),"Unknown bani.");
    const name=params.get("name")||"";
    const dir=safe(join(root,"public","banis"),slug);
    const backup=join(root,"generated","history",slug);
    const manifestPath=safe(dir,"manifest.json");
    const body=req.method==="POST"?Buffer.from(await req.arrayBuffer()):null;
    const manifest=read(manifestPath);
    const files:Asset[]=[];
    const publicDir=join(root,"public");
    const prefix="banis/"+slug+"/";
    const slots=new Map<string,{track:Record<string,string>;field:string;path:string}>();
    function add(filename:string,path:string,url:string,slot?:string){
      const stat=existsSync(path)?lstatSync(path):undefined;
      if(stat&&!stat.isFile())return;
      const kind=media.test(filename)?"Audio":/^\d+\.json$|^lines.json$|\.txt$/.test(filename)?"Text":
        /timings|word-times|^track-/.test(filename)?"Timing":filename==="glossary.json"?"Glossary":"Other";
      files.push({name:filename,kind,size:stat?.size||0,version:stat?stat.mtimeMs+"-"+stat.size:"",url,slot,missing:!stat,
        original:!!slot&&!url.startsWith("/"+prefix)});
    }
    manifest.tracks.forEach((track:Record<string,string>,i:number)=>{
      for(const field of ["audio","fallback"]){
        const source=track[field];
        if(!source)continue;
        const filename=source.split("/").at(-1)!;
        check(allowed.test(filename)&&media.test(filename)&&[filename,"recordings/"+filename,prefix+filename].includes(source),"Invalid audio path.");
        const path=safe(source.startsWith(prefix)?dir:source.includes("/")?safe(publicDir,"recordings"):publicDir,filename);
        const slot=(i+1)+(field==="fallback"?" fallback":"");
        slots.set(slot,{track,field,path});
        add(filename,path,"/"+source,slot);
      }
    });
    for(const f of readdirSync(dir)){
      if(allowed.test(f)&&!files.some(a=>a.url==="/"+prefix+f))add(f,safe(dir,f),"/"+prefix+f);
    }
    const slot=params.get("slot")||"";
    const selected=slots.get(slot);
    const asset=files.find(f=>f.name===name&&(f.slot||"")===slot);
    const history=existsSync(backup)?readdirSync(backup).filter(id=>id.endsWith(".meta")).map(id=>read(join(backup,id))):[];
    if(!body){
      if(name){
        check(asset&&!asset.missing&&asset.kind!=="Audio","File unavailable.");
        return Response.json({text:readFileSync(safe(dir,name),"utf8"),version:asset.version});
      }
      const missingPath=safe(dir,"missing.json");
      const missing:string[]=existsSync(missingPath)?read(missingPath):[];
      const ai=join(root,"generated","ai-drafts.json");
      const drafts=existsSync(ai)?read(ai):{};
      return Response.json({files,missing,drafts:Object.fromEntries(missing.filter(w=>Object.hasOwn(drafts,w)).map(w=>[w,drafts[w]])),
        history:history.sort((a,b)=>b.when-a.when)} satisfies Folder);
    }
    check(allowed.test(name)&&!["manifest.json","missing.json"].includes(name.toLowerCase())&&!/^(con|prn|aux|nul|com\d|lpt\d)\./i.test(name),"Use a simple filename. The manifest and missing list are managed automatically.");
    check(!slot||selected,"Invalid track.");
    const restore=history.find(h=>h.id===params.get("restore"));
    const remove=params.get("action")==="delete";
    check((asset?.version??"")===(params.get("version")||""),"File changed. Refresh the folder first.");
    check(!remove||asset&&!asset.missing,"File not found.");
    if(params.has("restore"))check(restore && restore.slot===slot && (slot||restore.name===name),"Wrong backup.");
    const path=selected?.path||safe(dir,name);
    check(asset||!existsSync(path),"That filename already exists.");
    const bytes=restore?readFileSync(join(backup,restore.id)):body;
    if(!remove)validate(name,bytes,dir);
    mkdirSync(backup,{recursive:true});
    const previous=name==="glossary.json"&&existsSync(path)?read(path):{};
    const id=randomUUID();
    if(existsSync(path)){
      const dest=join(backup,id);
      if(remove&&!asset?.original)renameSync(path,dest);
      else copyFileSync(path,dest);
      json(dest+".meta",{id,name,slot,when:Date.now()});
    }
    if(selected){
      // An original recording may serve several banis. Only change this slot.
      const local="_part-"+slot.replace(" ","-")+"."+name.split(".").at(-1);
      const target=safe(dir,local);
      if(!remove) put(target,bytes);
      selected.track[selected.field]=prefix+local;
      json(manifestPath,manifest);
    }else if(!remove) put(path,bytes);
    if(name==="glossary.json"){
      const glossary=remove?{}:JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/,""));
      const missingPath=safe(dir,"missing.json");
      const vocab=new Set<string>([...read(missingPath),...Object.keys(glossary),...Object.keys(previous)]);
      json(missingPath,[...vocab].filter(w=>!Object.hasOwn(glossary,w)));
      manifest.defined=Object.keys(glossary).length;
      manifest.total=vocab.size;
      json(manifestPath,manifest);
      const coverage=join(root,"lib","coverage.json");
      const stats=read(coverage);
      Object.assign(stats[slug],{defined:manifest.defined,total:manifest.total});
      json(coverage,stats);
    }
    return Response.json({ok:true});
  }catch(e){
    return Response.json({error:e instanceof Error?e.message:"Unable to update file."},{status:400});
  }
}
export {manage as GET,manage as POST};
