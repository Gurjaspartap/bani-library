"use client";

import {useState,useEffect} from "react";
import ReadingTheme from "@/components/ReadingTheme";
import Link from "next/link";
import type {Bani} from "@/lib/library";
import {useEnglish} from "./use-english";

export default function Glossary({item}:{item:Bani}){
  const study=useEnglish(item.slug);
  const [entries,load]=useState<[string,string][]>();
  const [gaps,setGaps]=useState<string[]>([]);
  const [missing,showMissing]=useState(false);
  const [query,search]=useState("");
  const [error,fail]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    const collator=new Intl.Collator("pa");
    Promise.all(["glossary","missing"].map(name=>fetch("/banis/"+item.slug+"/"+name+".json",{signal:controller.signal}).then(r=>r.json())))
      .then(([data,words])=>{
        load(Object.entries<string>({...data,...study?.words}).sort(([a],[b])=>collator.compare(a,b)));
        setGaps(words.filter((w:string)=>!Object.hasOwn(study?.words??{},w)).sort(collator.compare));
      })
      .catch(()=>{if(!controller.signal.aborted)fail(true);});
    return ()=>controller.abort();
  },[item.slug,study]);
  const q=query.normalize().trim().toLowerCase();
  const visible=missing?gaps.filter(w=>w.normalize().includes(q)).map(w=>[w,"Needs a meaning"]):
    entries?.filter(([word,definition])=>(word+" "+definition).normalize().toLowerCase().includes(q));
  const [limit,setLimit]=useState(100);
  return <main className="library"><div className="inner">
    <nav><Link href="/">← Library</Link>{item.name}<Link href={item.slug==="jaap-sahib"?"/jaap-sahib":"/read/"+item.slug}>Read</Link><ReadingTheme/></nav>
    <h2>Word meanings</h2>
    {!!study?.sources.length && <details><summary>Study sources</summary>
      {study.sources.map((url,i)=><p key={url}><a href={url} target="_blank" rel="noreferrer">{i+1}. {new URL(url).hostname}</a></p>)}
    </details>}
    <p>These study suggestions can vary by context. {item.slug!=="jaap-sahib" && <>Includes AI drafts and <a href="https://kaikki.org/dictionary/Punjabi/index.html">Wiktionary via Kaikki</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>).</>}</p>
    <div className="catalog-tools"><span>{visible?.length ?? 0} entries</span>
      {gaps.length>0 && <button onClick={()=>{showMissing(!missing);setLimit(100);search("");}}>{missing?"Show meanings":"Show "+gaps.length+" missing"}</button>}
      <input type="search" aria-label="Search meanings" placeholder="Word or English meaning" value={query} onChange={e=>{search(e.target.value);setLimit(100);}}/></div>
    {error?"Glossary unavailable.":!visible?"Loading…":!visible.length?"No matching words.":<dl className="dictionary">{visible.slice(0,limit).map(([word,meaning])=>
      <div key={word}><dt lang="pa">{word}</dt><dd>{meaning}{study?.words[word] && <small> · Study note</small>}</dd></div>)}</dl>}
    {visible && visible.length>limit && <button onClick={()=>setLimit(limit+100)}>Show more</button>}
  </div></main>;
}
