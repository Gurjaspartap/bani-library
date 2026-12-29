import {readFileSync,writeFileSync,existsSync,mkdirSync} from "node:fs";
import {sections} from "./sections.mjs";
import {execFileSync} from "node:child_process";
import {timeline} from "./word-clock.mjs";
import {tokens} from "./alignment.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const save=(p,data)=>writeFileSync(p,JSON.stringify(data)+"\n");
const urls=read("scripts/recordings.json");
const dictionary={};
for(const row of readFileSync("generated/punjabi.jsonl","utf8").trim().split("\n")){
  const {word,senses}=JSON.parse(row);
  if(!/^[ਁ-੿]+$/u.test(word))continue;
  const meaning=senses.flatMap(s=>s.glosses||[]).find(g=>g.length<65 && !/form of|spelling of|plural of|inflection|alternative|pronunciation|participle|singular|plural|subjunctive|oblique|vocative/i.test(g));
  if(meaning)dictionary[word]??=meaning;
}
const seed=read("public/jaap-glossary.json");
const reviewed=read("lib/reviewed-drafts.json");
const study={...dictionary,...reviewed,...seed,...read("lib/study-words.json")};
const stats={};
for(const {slug,start,end} of read("lib/catalog.json")){
  const dir="public/banis/"+slug;
  mkdirSync(dir,{recursive:true});
  const jaap=slug==="jaap-sahib";
  const lines=jaap?read("public/jaap-lines.json").map(l=>l.text):
    Array.from({length:end-start+1},(_,i)=>read(dir+"/"+(start+i)+".json")).flat();
  const vocab=jaap?Object.keys(seed):[...new Set(lines.flatMap(tokens).filter(w=>/[\p{L}\p{N}ੴ]/u.test(w)))];
  const override="scripts/glosses/"+slug+".json";
  const senses=existsSync(override)?{...study,...read(override)}:study;
  const glossary=jaap?seed:Object.fromEntries(vocab.filter(w=>senses[w]).map(w=>[w,senses[w]]));
  save(dir+"/missing.json",vocab.filter(w=>!glossary[w]));
  save(dir+"/glossary.json",glossary);
  const tracks=[];
  if(jaap){
    const aligned=read("public/jaap-lines.json");
    save(dir+"/lines.json",aligned);
    save(dir+"/word-times-cs.json",read("public/jaap-word-times-cs.json"));
    tracks.push({id:4,source:urls[4],audio:"recordings/4.mp3",voice:"Kabaal Singh Hazoor Sahib Wale",
      duration:aligned.at(-1).end,lines:aligned.filter(l=>l.start!==null).length,method:"MMS forced alignment"});
  }else{
    const [first,...cuts]=sections[slug];
    for(const [i,from] of cuts.entries()){
      const id=first+i;
      const path="generated/levels/"+id+".bin";
      if(!existsSync(path))continue;
      let levels=readFileSync(path);
      let audio="recordings/"+id+".mp3";
      if(slug==="benti-chaupai"){
        const source=audio;
        audio="recordings/benti-chaupai.mp3";
        if(!existsSync("public/"+audio)) execFileSync(process.env.FFMPEG||"ffmpeg",["-v","error","-ss","114","-i","public/"+source,"-t","281.5","-c","copy","public/"+audio]);
        levels=levels.subarray(114*50,395.5*50);
      }
      const file=({13:"chandi-di-vaar",57:"khalsa-mahima",80:"zafarnama"})[id];
      let rows=file?read(dir+"/timings.json"):lines.slice(from,cuts[i+1]).map(text=>({text}));
      if(id===61) rows=rows.slice(0,945-from);
      if(id===33) rows=[...rows.slice(0,13),rows[32]];
      if(id===34) rows=[rows[0],...lines.slice(16221,16240).map(text=>({text})),{text:lines[16241]},...rows.slice(1)];
      const duration=levels.length/50;
      const rate=rows.map(r=>r.text).join("").length/duration;
      if(rate<6||rate>19) console.warn("Check",slug,id,rate);
      const anchors=id===0?{0:6.42,5:30.38,9:49.75,14:73.6,18:92.06,22:111.3,26:131.7,31:154.6,35:175.9,36:180.64,37:185.96,38:191.5,39:196.14,40:201.56,41:206.74}
        :slug==="benti-chaupai"?{0:.34,1:2.15,2:3.35,3:6.2,4:8.86,16:40.6,37:98.27,38:100.86,58:156.54,59:159.8,79:216.54,80:219.36,98:270.25,99:272.92,100:275.57,101:278.64}
        :id===79?{0:.65,42:114.34,144:395.5}:null;
      const count=rows.length;
      if(id===0) rows.push(...rows.slice(-2));
      const cues=timeline(rows,levels,Math.max(0,levels.findIndex(v=>v>120)/50),anchors);
      const filename="track-"+id+".json";
      const aligned="generated/alignment/"+slug+"/"+filename;
      const original=aligned.replace(/\.json$/, ".original.json");
      const output=dir+"/"+filename;
      // Only retain a candidate the alignment worker actually published.
      const keep=existsSync(aligned) && existsSync(output) && existsSync(original) &&
        readFileSync(aligned).equals(readFileSync(output)) &&
        read(original).every((row,j,all)=>all.length===cues.length && row.text===cues[j].text &&
          all.at(-1).end===duration);
      if(!keep) save(output,cues);
      tracks.push({id,source:urls[id],audio:file?file+".mp3":audio,duration,
        data:filename,lines:keep && id!==0?read(output).length:count,method:keep?"MMS forced alignment":file||anchors?"line anchors":"pause estimate"});
    }
  }
  const entry={lines:lines.length,defined:vocab.filter(w=>glossary[w]).length,total:vocab.length,
    tracks:tracks.length,expected:jaap?1:sections[slug].length-1,timed:tracks.reduce((sum,t)=>sum+t.lines,0)};
  stats[slug]=entry;
  save(dir+"/manifest.json",{slug,...entry,text:jaap?"lines.json":{start,end},glossary:"glossary.json",tracks});
}
save("lib/coverage.json",stats);
