"use client";

import {useState} from "react";
import Link from "next/link";
import {Headphones,BookOpen} from "lucide-react";
import type {Bani} from "@/lib/library";

export default function Catalog({items}:{items:Bani[]}){
  const [query,search]=useState("");
  const visible=items.filter(b=>(b.title+" "+b.name).normalize().toLowerCase().includes(query.trim().normalize().toLowerCase()));
  return <>
    <div className="catalog-tools">
      <h2>{visible.length} selections</h2>
      <input type="search" aria-label="Search banis" placeholder="Search in English or Gurmukhi" value={query} onChange={e=>search(e.target.value)}/>
    </div>
    <div className="catalog-list">
      {visible.map(item=>{
        const jaap=item.slug==="jaap-sahib";
        const listen=jaap?"/jaap-sahib":"/listen/"+item.slug;
        const read=jaap?listen:"/read/"+item.slug;
        return <section className="catalog-row" key={item.slug}>
          <Link className="identity" href={item.audio?listen:read} prefetch={false}>
            <strong lang="pa">{item.title}</strong>{item.name}
          </Link>
          <dl>
            <div><dt>Text</dt><dd>{item.lines.toLocaleString("en")} lines</dd></div>
            <div><dt>Audio</dt><dd>{item.tracks} {item.tracks===1?"track":"tracks"}</dd></div>
            <div><dt>Word timing</dt><dd>{!item.audio?"Pending":jaap?"Speech aligned":"Estimated"}<br/>{item.timed} / {item.lines} lines</dd></div>
            <div><dt>Glossary</dt><dd>{item.defined} / {item.total}<br/>word forms</dd></div>
          </dl>
          <div className="actions">
            {item.audio && <Link href={listen} prefetch={false}><Headphones size={16}/> Listen</Link>}
            {!jaap && <Link href={read} prefetch={false}><BookOpen size={16}/> Read</Link>}
            <Link href={"/glossary/"+item.slug} prefetch={false}>Glossary</Link>
          </div>
        </section>;
      })}
      {!visible.length && <p>No matching bani. Try a shorter name.</p>}
    </div>
  </>;
}
