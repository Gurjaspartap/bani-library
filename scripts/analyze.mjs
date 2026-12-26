import {execFileSync} from "node:child_process";
import {existsSync,writeFileSync,readFileSync,mkdirSync} from "node:fs";
const ffmpeg=process.env.FFMPEG || "ffmpeg";
const ids=Object.keys(JSON.parse(readFileSync("scripts/recordings.json")));
mkdirSync("generated/levels",{recursive:true});
for(const id of (process.argv.includes("--follow") ? ids.sort((a,b)=>a-b) : ids)){
  const file=({13:"chandi-di-vaar",57:"khalsa-mahima",80:"zafarnama"})[id] || "recordings/"+id;
  const path="generated/levels/"+id+".bin";
  if(existsSync(path))continue;
  if(process.argv.includes("--follow")){
    for(let i=0;i<90 && !existsSync("public/"+file+".mp3");i++)await new Promise(r=>setTimeout(r,2000));
  }
  if(!existsSync("public/"+file+".mp3"))continue;
  // One unsigned amplitude sample every 20 ms, used only as a pause detector.
  const bytes=execFileSync(ffmpeg,["-v","error","-i","public/"+file+".mp3","-af","aresample=8000,aformat=channel_layouts=mono,aeval=abs(val(0)),aresample=50","-f","s16le","-"],{maxBuffer:8e6});
  if(bytes.length<1000)throw Error(file);
  const envelope=Buffer.alloc(bytes.length/2);
  for(let i=0;i<envelope.length;i++)envelope[i]=Math.max(0,Math.round(22*Math.log(Math.max(1,bytes.readInt16LE(i*2)))));
  writeFileSync(path,envelope);
  console.log(id,envelope.length/50);
}
