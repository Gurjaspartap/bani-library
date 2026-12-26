import {useEffect, useState} from "react";

export type English = Record<string,string>;
export const meaning = (data:English, line:string) => data[line.trim().replace(/\s+/g," ")];

type Study={lines:English;words:English;sources:string[];wordLines:string[]};
export function useEnglish(slug:string) {
  const [state,set]=useState<{slug:string; data:Study}>();
  useEffect(()=>{
    if(slug==="jaap-sahib")return;
    const controller=new AbortController();
    let last="";
    async function load(){
      if(document.hidden || controller.signal.aborted)return;
      try {
        const response=await fetch(`/banis/${slug}/study.json`,{signal:controller.signal,cache:"no-cache"});
        if(!response.ok)return;
        const raw=await response.text();
        if(raw!==last && !controller.signal.aborted){
          set({slug,data:JSON.parse(raw)});
          last=raw;
        }
      } catch { /* Keep the original text available offline. */ }
    }
    void load();
    const timer=setInterval(load,60000);
    return ()=>{controller.abort();clearInterval(timer);};
  },[slug]);
  return state?.slug===slug ? state.data : undefined;
}
