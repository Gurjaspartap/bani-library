"use client";

import {useEffect, useState} from "react";
import Ardas from "./ardas";
import Link from "next/link";
import {Check, ChevronDown, Moon, Sunrise, Sunset, Sparkles, BookOpen, Headphones} from "lucide-react";
import "./nitnem.css";

const groups = [
  {title:"Morning", icon:Sunrise, items:[
    ["japji","Japji Sahib"],["jaap","Jaap Sahib","/jaap-sahib"],
    ["savaiye","Tav Prasad Savaiye","/read/tav-prasad-savaiye"],["am","Morning Ardas"]
  ]},
  {title:"After sunset",icon:Sunset,items:[["rehras","Sodar Rehras Sahib"],["pm","Evening Ardas"]]},
  {title:"Before sleep",icon:Moon,items:[["sohila","Kirtan Sohila"]]}
];
const ids=groups.flatMap(g=>g.items.map(item=>item[0]));
const storageKey="nitnem:v1";
type Log=Record<string,string[]>;
const complete=(list:string[]=[])=>ids.every(id=>list.includes(id));
function dateKey(d:Date){
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
function offset(key:string,n:number){
  const d=new Date(key+"T12:00:00");
  d.setDate(d.getDate()+n);
  return dateKey(d);
}
function read():Log{
  const data=JSON.parse(localStorage.getItem(storageKey) || "{}");
  return Object.fromEntries(Object.entries(data).filter((pair):pair is [string,string[]]=>
    /^\d{4}-\d{2}-\d{2}$/.test(pair[0])&&Array.isArray(pair[1])&&pair[1].every(id=>ids.includes(id))));
}
function streaks(log:Log,today:string){
  const days=Object.keys(log).filter(d=>d<=today&&complete(log[d])).sort();
  let best=0,run=0;
  days.forEach((day,i)=>{
    run=i && offset(day,-1)===days[i-1]?run+1:1;
    best=Math.max(best,run);
  });
  return {best,current:days.length && (days.at(-1) ?? "") >= offset(today,-1)?run:0,total:days.length};
}
const encouragement=[
  "Take a quiet moment for your first Paath.",
  "You made time for Paath today. Keep going at your own pace.",
  "One recitation at a time. Carry that stillness into your day.",
  "A steady practice grows one day at a time.",
  "Make space for a moment of reflection.",
  "Thank you for making time for your practice.",
  "One step left. Take it when the time is right.",
  "Nitnem complete. May the peace of your Paath stay with you."
];

export default function Nitnem(){
  const [log,setLog]=useState<Log>({});
  const [today,setToday]=useState("");
  const [selected,select]=useState("");
  const [offline,warn]=useState(false);
  const [prayer,setPrayer]=useState(false);
  const [open,expand]=useState(false);
  useEffect(()=>{
    function refresh(){
      const now=dateKey(new Date());
      setToday(now);
      select(day=>day<offset(now,-6)||day>now?"":day);
    }
    function sync(){try{setLog(read());warn(false);}catch{warn(true);}}
    function changed(e:StorageEvent){if(!e.key||e.key===storageKey)sync();}
    refresh();sync();
    const timer=setInterval(refresh,15000);
    window.addEventListener("focus",refresh);
    window.addEventListener("storage",changed);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",refresh);window.removeEventListener("storage",changed);};
  },[]);
  if(!today)return null;
  const day=selected||today;
  const list=log[day]||[];
  const count=ids.filter(id=>list.includes(id)).length;
  const done=complete(list);
  const {best,current,total}=streaks(log,today);
  function toggle(id:string){
    const now=dateKey(new Date());
    if(now!==today){setToday(now);select("");return;}
    const updated={...log,[day]:list.includes(id)?list.filter(x=>x!==id):[...list,id]};
    setLog(updated);
    try{localStorage.setItem(storageKey,JSON.stringify(updated));warn(false);}catch{warn(true);}
  }
  const date=new Date(day+"T12:00:00").toLocaleDateString("en",{weekday:"long",month:"short",day:"numeric"});
  return <section className="nitnem" aria-label="Daily Nitnem">
    <button className="nit-summary" aria-expanded={open} aria-controls="daily-list" onClick={()=>expand(!open)}>
      <span className="nit-ring" style={{background:"conic-gradient(var(--accent) "+count/ids.length*100+"%,var(--line) 0)"}}>
        <span>{done?<Check aria-label="Complete"/>:count+"/"+ids.length}</span>
      </span>
      <span className="nit-name"><strong>Daily Nitnem</strong><small>{day===today?"Today · ":""}{date}</small></span>
      <span className="nit-streak"><b>{current}</b> day streak</span><ChevronDown size={19}/>
    </button>
    <div aria-live="polite" className="nit-message" data-done={done}>
      {done&&<Sparkles size={18}/>}{day===today||done?encouragement[count]:count+" of 7 completed on "+date}
    </div>
    <div id="daily-list" hidden={!open}>
      <div className="nit-week">{Array.from({length:7},(_,i)=>{
        const key=offset(today,i-6),d=new Date(key+"T12:00:00");
        const n=ids.filter(id=>log[key]?.includes(id)).length;
        return <button key={key} aria-pressed={day===key} aria-label={d.toDateString()+", "+n+" of 7 complete"}
          onClick={()=>select(key===today?"":key)}>
          {i===6?"Today":d.toLocaleDateString("en",{weekday:"short"})}
          <b>{n===7?<Check size={18}/>:d.getDate()}</b>
          <span style={{width:n/7*76+"%"}}/>
        </button>;
      })}</div>
      <div className="nit-stats"><span>Best streak <b>{best} {best===1?"day":"days"}</b></span><span>Days completed <b>{total}</b></span></div>
      <div className="nit-groups">{groups.map(({title,icon:Icon,items})=>
        <fieldset key={title}><legend><Icon size={17}/>{title}</legend>
          {items.map(([id,name,url])=><div className="nit-row" key={id}>
            <label><input type="checkbox" checked={list.includes(id)} onChange={()=>toggle(id)}/>{name}</label>
            {(id==="am"||id==="pm")&&<button className="ardas-open" aria-label={"Listen to "+name} onClick={()=>setPrayer(true)}><Headphones size={18}/></button>}
            {url&&<Link href={url} prefetch={false} aria-label={"Open "+name}><BookOpen size={17}/></Link>}
          </div>)}
        </fieldset>)}</div>
      <div className="nit-info">
        <a href="https://sgpc.net/storage/2025/06/Sikh-Rehat-Maryada-English-n.pdf#page=20" target="_blank" rel="noreferrer">SGPC · Sikh Rehat Maryada, Article IV ↗</a>
        <p>Five recitations and two Ardas. Check all seven for a complete day. Streaks follow your local calendar and are saved in this browser.</p>
      </div>
    </div>
    {prayer&&<Ardas close={()=>setPrayer(false)}/>}
    {offline&&<p role="alert">Storage unavailable. Changes may be lost when you leave.</p>}
  </section>;
}
