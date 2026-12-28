"use client";

import Link from "next/link";
import {useEffect, useState} from "react";
import type {Bani} from "@/lib/library";
import Paath from "./paath";
import {useEnglish} from "./use-english";

type Track = {id:number; audio:string; data:string; duration:number; voice?:string};
type Cue = {text:string; start:number; end:number; tokenIndexes:number[]; words:number[]};
type Playback = {
  tracks:Track[]; glossary:Record<string,string>; part:number;
  lines:(Cue & {verse:number})[]; words:number[][];
};

export default function TrackReader({item,base}:{item:Bani;base:string}) {
  const [part,choose]=useState(0);
  const drafts=useEnglish(item.slug);
  const [data,loaded]=useState<Playback>();
  const [error,fail]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    async function read(file:string) {
      const res=await fetch(`/banis/${item.slug}/${file}`,{signal:controller.signal,cache:"no-store"});
      if(res.status===404 && file==="glossary.json")return {};
      if(!res.ok) throw Error(file);
      return res.json();
    }
    async function open(){
      const [{tracks},glossary]=await Promise.all([read("manifest.json"),read("glossary.json")]);
      const cues:Cue[]=await read(tracks[part].data);
      if(!cues.length) throw Error("Empty track");
      loaded({part,tracks,glossary,lines:cues.map((row,i)=>({...row,verse:i+1})),words:cues.map(row=>row.words)});
    }
    open().catch(()=>{if(!controller.signal.aborted) fail(true);});
    return ()=>controller.abort();
  },[item.slug,part]);

  if(error || data?.part!==part) return <main className="library"><div className="inner">
    <Link href="/">← Library</Link>
    <p role="status">{error?"Recording data unavailable. Reload to retry.":"Opening "+item.name+"…"}</p>
    <Link href={"/read/"+item.slug}>Read full text</Link>
  </div></main>;
  const track=data.tracks[part];
  return <Paath key={part} title={item.title} name={item.name}
    voice={(track.voice ?? (track.id===0?"Baba Bhag Singh":"Kabaal Singh"))+" · Estimated word timing"}
    textLink={"/read/"+item.slug} glossary={data.glossary} studyWords={drafts?.words} wordLines={drafts?.wordLines}
    sources={[(track.audio.startsWith("banis/")?"/":base)+track.audio]}
    lines={data.lines} words={data.words} drafts={drafts?.lines} references={drafts?.sources}
    parts={data.tracks.length>1?<select aria-label="Recording part" value={part} onChange={e=>choose(+e.target.value)}>
      {data.tracks.map((t,i)=><option key={t.id} value={i}>Part {i+1} · {Math.ceil(t.duration/60)} min</option>)}
    </select>:null}
  />;
}
