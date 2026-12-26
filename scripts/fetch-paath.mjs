import {readFileSync, mkdirSync, existsSync, renameSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const urls=JSON.parse(readFileSync("scripts/recordings.json"));
const ids=Object.keys(urls).filter(id=>![13,57,80].includes(+id));
mkdirSync("public/recordings",{recursive:true});
async function worker(){
  while(ids.length){
    const id=ids.shift(), path="public/recordings/"+id+".mp3";
    if(existsSync(path)) continue;
    const url=new URL(urls[id]);
    if(url.origin!=="https://gurmatveechar.com" || !url.pathname.startsWith("/audios/Gurbani_Ucharan/"))throw Error("Unexpected source");
    try{
      await promisify(execFile)("curl.exe",["-fsS","--retry","2","--max-time","180",url.href,"-o",path+".part"]);
      renameSync(path+".part",path);
      console.log("Saved",id);
    }catch{console.error("Failed",id);}
  }
}
await Promise.all(Array.from({length:3},worker));
