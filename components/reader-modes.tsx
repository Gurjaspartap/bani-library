"use client";

import {useEffect, useState, useRef, type PointerEvent, type MouseEvent} from "react";
import {Maximize, Minimize, X} from "lucide-react";
import "./reader-modes.css";

type Mode="inline"|"side"|"plain";

export function WordTokens({line}:{line:string}){
  return line.split(/(\s+)/).map((word,i)=>i%2 ? word : <span key={i} data-token>{word}</span>);
}

export function useReaderMode(glossary:Record<string,string>,onChange?:(mode:Mode)=>void){
  const [entry,show]=useState<{word:string;note:string}>();
  const timer=useRef<number|undefined>(undefined);
  const start=useRef({x:0,y:0});
  const held=useRef(false);
  function cancel(){window.clearTimeout(timer.current);}
  useEffect(()=>cancel,[]);
  function press(e:PointerEvent<HTMLElement>){
    cancel();
    held.current=false;
    const token=(e.target as HTMLElement).closest("[data-token]");
    if(!token || !e.isPrimary || e.button!==0)return;
    const word=token.textContent?.trim();
    if(!word)return;
    start.current={x:e.clientX,y:e.clientY};
    timer.current=window.setTimeout(()=>{
      held.current=true;
      show({word,note:Object.hasOwn(glossary,word)?glossary[word]:"No glossary entry for this word yet."});
    },500);
  }
  const gesture={
    onPointerDown:press,onPointerUp:cancel,onPointerCancel:cancel,onPointerLeave:cancel,
    onPointerMove(e:PointerEvent<HTMLElement>){
      if(Math.hypot(e.clientX-start.current.x,e.clientY-start.current.y)>10)cancel();
    },
    onContextMenu(e:MouseEvent<HTMLElement>){
      if((e.target as HTMLElement).closest("[data-token]"))e.preventDefault();
    },
    onClickCapture(e:MouseEvent<HTMLElement>){
      if(held.current && e.detail){e.preventDefault();e.stopPropagation();held.current=false;}
      else show(undefined);
    }
  };
  const [plain,setPlain]=useState(false);
  const [full,setFull]=useState(false);
  const mode:Mode=plain?"plain":full?"side":"inline";
  useEffect(()=>{
    if(!full)return;
    function changed(){if(!document.fullscreenElement){show(undefined);setFull(false);}}
    function escape(e:KeyboardEvent){
      if(e.key==="Escape")show(undefined);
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
  const controls=<> <div className="reader-tools" role="group" aria-label="Reading layout">
    <button aria-pressed={plain} onClick={()=>{
      onChange?.(plain ? (full?"side":"inline") : "plain");
      setPlain(!plain);
    }}>Text only</button>
    <button onClick={expand} aria-label={full?"Exit full screen":"Full screen"} title={full?"Exit full screen":"Full screen"}>
      {full?<Minimize size={18}/>:<Maximize size={18}/>}
    </button>
  </div>
  {full && entry && <div className="word-card" role="status">
    <strong lang="pa">{entry.word}</strong><span lang="en">{entry.note}</span>
    <button aria-label="Close meaning" onClick={()=>show(undefined)}><X size={18}/></button>
  </div>}</>;
  return {mode,controls,toggleFullscreen:expand,attrs:{...(full?gesture:{}),"data-mode":mode,"data-full":full}};
}

export function LineNote({line,n,note}:{line:string;n:number;note?:string}){
  return <div className="line-note" aria-live="polite" aria-atomic="true">
    <small>English meaning · Line {n}</small>
    <div lang="pa">{line}</div>
    <div lang="en">{note || "No English study note for this line yet."}</div>
  </div>;
}
