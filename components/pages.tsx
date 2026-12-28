"use client";

import ReadingTheme from "@/components/ReadingTheme";
import Link from "next/link";
import { useState, useEffect } from "react";
import type { Bani } from "@/lib/library";
import {meaning,useEnglish} from "./use-english";

export default function Pages({item}:{item:Bani}){
  const [page,go]=useState(item.start);
  const study=useEnglish(item.slug);
  const drafts=study?.lines;
  const [english,toggle]=useState(true);
  const [result,show]=useState<{page:number;lines:string[] | null}>();
  useEffect(()=>{
    const controller=new AbortController();
    fetch(`/banis/${item.slug}/${page}.json`,{signal:controller.signal})
      .then(response=>response.json())
      .then(lines=>show({page,lines}))
      .catch(()=>{if(!controller.signal.aborted) show({page,lines:null});});
    window.scrollTo(0,0);
    return ()=>controller.abort();
  },[item.slug,page]);
  return <main className="library"><div className="inner">
    <nav><Link href="/">← Library</Link>{item.name}
      {item.audio && <Link href={"/listen/"+item.slug}>Listen</Link>}
    <ReadingTheme/></nav>
    <header lang="pa">{item.title}</header>
    <nav className="pager">
      <button disabled={page===item.start} onClick={()=>go(page-1)}>← Previous</button>
      <select aria-label="Digital page" value={page} onChange={e=>go(+e.target.value)}>
        {Array.from({length:item.end-item.start+1},(_,i)=>
          <option key={i} value={item.start+i}>Page {item.start+i}</option>)}
      </select>
      <button disabled={page===item.end} onClick={()=>go(page+1)}>Next →</button>
    </nav>
    {result?.page!==page ? "Loading…" : !result.lines ? "Page unavailable. Reload to retry." :
      <>
        {drafts && <button className="line-english" aria-pressed={english}
          onClick={()=>toggle(!english)}>English · Study notes
          {" ("+result.lines.filter(line=>meaning(drafts,line)).length+"/"+result.lines.length+")"}
        </button>}
        {!!study?.sources.length && <details><summary>Study sources and AI-assisted interpretations</summary>
          {study.sources.map((url,i)=><p key={url}><a href={url} target="_blank" rel="noreferrer">{i+1}. {new URL(url).hostname}</a></p>)}
        </details>}
        <article lang="pa">{result.lines.map((line,i)=>{
          const translation=english && drafts && meaning(drafts,line);
          return <p key={i}>{line}<button type="button" className="flag-line" data-flag-line={"Page "+page+" · Line "+(i+1)} aria-label={"Flag issue on line "+(i+1)}>⚑ Flag</button>{translation && <span lang="en">{translation}</span>}</p>;
        })}</article>
      </>}
  </div></main>;
}
