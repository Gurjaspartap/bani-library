"use client";

import {LineNote,WordTokens,useReaderMode} from "./reader-modes";
import ReadingTheme from "@/components/ReadingTheme";
import Link from "next/link";
import { useState, useEffect } from "react";
import type { Bani } from "@/lib/library";
import {meaning,useEnglish} from "./use-english";

export default function Pages({item}:{item:Bani}){
  const [page,go]=useState(item.start);
  const study=useEnglish(item.slug);
  const drafts=study?.lines;
  const [glossary,setGlossary]=useState<Record<string,string>>({});
  const {mode,controls,attrs}=useReaderMode(glossary);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(`/banis/${item.slug}/glossary.json`,{signal:controller.signal})
      .then(r=>r.ok?r.json():{}).then(data=>{if(!controller.signal.aborted)setGlossary(data);})
      .catch(()=>{if(!controller.signal.aborted)setGlossary({});});
    return ()=>controller.abort();
  },[item.slug]);
  const [selected,select]=useState(0);
  function change(next:number){select(0);go(next);}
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
  return <main className="library" {...attrs}><div className="inner">
    <nav><Link href="/">← Library</Link>{item.name}
      {item.audio && <Link href={"/listen/"+item.slug}>Listen</Link>}
    <ReadingTheme/></nav>
    <header lang="pa">{item.title}</header>
    {controls}
    <nav className="pager">
      <button disabled={page===item.start} onClick={()=>change(page-1)}>← Previous</button>
      <select aria-label="Digital page" value={page} onChange={e=>change(+e.target.value)}>
        {Array.from({length:item.end-item.start+1},(_,i)=>
          <option key={i} value={item.start+i}>Page {item.start+i}</option>)}
      </select>
      <button disabled={page===item.end} onClick={()=>change(page+1)}>Next →</button>
    </nav>
    {result?.page!==page ? "Loading…" : !result.lines ? "Page unavailable. Reload to retry." :
      <>
        {mode==="inline" && !!study?.sources.length && <details><summary>Study sources and AI-assisted interpretations</summary>
          {study.sources.map((url,i)=><p key={url}><a href={url} target="_blank" rel="noreferrer">{i+1}. {new URL(url).hostname}</a></p>)}
        </details>}
        <div className="page-split" key={page}>
        <article lang="pa">{result.lines.map((line,i)=>{
          const translation=drafts && meaning(drafts,line);
          return <p key={i}>{mode==="side" ? <button lang="pa" aria-pressed={selected===i}
            onClick={()=>select(i)}><WordTokens line={line}/></button> : mode==="plain"?<WordTokens line={line}/>:line}<button type="button" className="flag-line" data-flag-line={"Page "+page+" · Line "+(i+1)} aria-label={"Flag issue on line "+(i+1)}>⚑ Flag</button>{translation && <span lang="en">{translation}</span>}</p>;
        })}</article>
        {mode==="side" && result.lines[selected] && <aside aria-label="Line meaning" key={selected}>
          <LineNote line={result.lines[selected]} n={selected+1} note={drafts && meaning(drafts,result.lines[selected])}/>
          <small>Select a line to see its meaning.</small>
        </aside>}
        </div>
      </>}
  </div></main>;
}
