"use client";

import {useEffect, useState} from "react";
import {Maximize, Minimize} from "lucide-react";
import "./reader-modes.css";

type Mode="inline"|"side"|"plain";

export function useReaderMode(onChange?:(mode:Mode)=>void){
  const [plain,setPlain]=useState(false);
  const [full,setFull]=useState(false);
  const mode:Mode=plain?"plain":full?"side":"inline";
  useEffect(()=>{
    if(!full)return;
    function changed(){if(!document.fullscreenElement)setFull(false);}
    function escape(e:KeyboardEvent){
      if(e.key==="Escape" && !document.querySelector("dialog[open]"))setFull(false);
    }
    document.addEventListener("fullscreenchange",changed);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("fullscreenchange",changed);
      document.removeEventListener("keydown",escape);
      if(document.fullscreenElement===document.documentElement)void document.exitFullscreen().catch(()=>{});
    };
  },[full]);
  function expand(){
    if(!full && !plain)onChange?.("side");
    setFull(!full);
    // Keep the viewport layout on phones that decline the native request.
    if(!full && document.fullscreenEnabled)void document.documentElement.requestFullscreen().catch(()=>{});
  }
  const controls=<div className="reader-tools" role="group" aria-label="Reading layout">
    <button aria-pressed={plain} onClick={()=>{
      onChange?.(plain ? (full?"side":"inline") : "plain");
      setPlain(!plain);
    }}>Text only</button>
    <button onClick={expand} aria-label={full?"Exit full screen":"Full screen"} title={full?"Exit full screen":"Full screen"}>
      {full?<Minimize size={18}/>:<Maximize size={18}/>}
    </button>
  </div>;
  return {mode,controls,attrs:{"data-mode":mode,"data-full":full}};
}

export function LineNote({line,n,note}:{line:string;n:number;note?:string}){
  return <div className="line-note" aria-live="polite" aria-atomic="true">
    <small>English meaning · Line {n}</small>
    <div lang="pa">{line}</div>
    <div lang="en">{note || "No English study note for this line yet."}</div>
  </div>;
}
