import {useEffect, useState} from "react";

export type English = Record<string,string>;
export const meaning = (data:English, line:string) => data[line.trim().replace(/\s+/g," ")];

type Study={lines:English;words:English;sources:string[];wordLines:string[]};
export function useEnglish(slug:string) {
  const [state,set]=useState<{slug:string; data:Study}>();
  useEffect(()=>{
    if(slug==="jaap-sahib")return;
    const controller=new AbortController();
    let lastStudy="", loading=false;
    const get=async (name:string)=>{
      try {
        const response=await fetch(`/banis/${slug}/${name}.json`,{signal:controller.signal,cache:"no-cache"});
        return response.ok ? await response.text() : null;
      } catch {return null;}
    };
    async function load(){
      if(loading || document.hidden || controller.signal.aborted)return;
      loading=true;
      try {
        const review=await get("study");
        if(controller.signal.aborted)return;
        const raw=review || lastStudy;
        if(!raw || raw===lastStudy)return; set({slug,data:JSON.parse(raw)}); lastStudy=raw;
      } catch { /* Retain the last complete set if a file changes mid-read. */ }
      finally {loading=false;}
    }
    void load();
    document.addEventListener("visibilitychange",load);
    const timer=setInterval(load,60000);
    return ()=>{controller.abort();clearInterval(timer);document.removeEventListener("visibilitychange",load);};
  },[slug]);
  return state?.slug===slug ? state.data : undefined;
}
