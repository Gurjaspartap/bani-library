"use client";

import {LineNote,WordTokens,useReaderMode} from "./reader-modes";
import ReadingTheme from "@/components/ReadingTheme";
import Link from "next/link";
import {retime, retimeToDuration, type Marks} from "@/lib/retime";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Pause, Play, SkipBack, SkipForward, Plus, Keyboard } from "lucide-react";
import "./paath.css";
import {useExclusiveAudio} from "./use-exclusive-audio";
import {meaning, type English} from "./use-english";

type Line = {
  tokenIndexes?: number[];
  text: string; english?: string; verse: number; metre?: string;
  start: number | null; end: number | null;
};
type Props = {
  title: string; name: string; voice: string; sources: string[];
  lines: Line[]; words?: number[][]; glossary?: Record<string, string>;
  textLink?: string;
  parts?: React.ReactNode;
  drafts?: English;
  references?: string[];
  studyWords?: English;
  wordLines?: string[];
  allowLocalRecording?: boolean;
};

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

const noGlossary = {};
export default function Paath({title, name, voice, sources, lines:original, words:rawWords, glossary=noGlossary, textLink, parts, drafts, references,studyWords,wordLines,allowLocalRecording=false}: Props) {
  const [marks, setMarks] = useState<Marks>({});
  const [syncing, setSyncing] = useState(false);
  const [customAudio,setCustomAudio] = useState<string|null>(null);
  const [customName,setCustomName] = useState("");
  const [customDuration,setCustomDuration] = useState<number|null>(null);
  const customUrl=useRef<string|null>(null);
  useEffect(()=>()=>{if(customUrl.current)URL.revokeObjectURL(customUrl.current);},[]);
  const end=original.at(-1)?.end ?? 0;
  const storageKey="paath-sync:"+(customName ? "local:"+customName : sources[0])+":"+end;
  const adjust=useMemo(()=>customAudio
    ? (customDuration ? retimeToDuration(marks,end,customDuration) : null)
    : (Object.keys(marks).length ? retime(marks,end) : null),[marks,end,customAudio,customDuration]);
  const lines=useMemo(()=>adjust ? original.map(line=>({...line,
    start:line.start===null ? null : adjust(line.start),
    end:line.end===null ? null : adjust(line.end)
  })) : original,[original,adjust]);
  const words=useMemo(()=>adjust ? rawWords?.map(row=>row.map(t=>adjust(t/100)*100)) : rawWords,[rawWords,adjust]);
  const verses = Boolean(lines[0].english);
  const audio = useExclusiveAudio();
  const paper = useRef<HTMLDivElement>(null);
  const readingOpening = useRef(true);
  const loopLine = useRef<number | null>(null);
  const [repeat, setRepeat] = useState(false);
  const [lyrics, setLyrics] = useState(true);
  const [browsing, setBrowsing] = useState(false);
  const [index, select] = useState(0);
  const [follow, setFollow] = useState(true);
  const {mode,controls,toggleFullscreen,attrs}=useReaderMode(glossary,next=>{
    if(next==="plain")audio.current?.pause();
    if(next!=="inline")setSyncing(false);
  });
  const english=mode==="inline";
  const [playing, setPlaying] = useState(false);
  const [shortcutHelp, setShortcutHelp] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [error, report] = useState("");
  // A single src lets the browser switch tracks without a second load on mount.
  const singleSource = customAudio ?? (sources.length === 1 ? sources[0] : undefined);
  function resetRecording() {
    audio.current?.pause();
    if (customUrl.current) URL.revokeObjectURL(customUrl.current);
    customUrl.current = null;
    loopLine.current = null;
    readingOpening.current = true;
    setRepeat(false);
    setPlaying(false);
    setCustomDuration(null);
    setDuration(end);
    setMarks({});
    setSyncing(false);
    setBrowsing(false);
    setTime(0);
    select(0);
    define("");
    setSpoken("");
    paper.current?.querySelector(".spoken")?.classList.remove("spoken");
  }
  function loadLocalRecording(file:File){
    if(!file.type.startsWith("audio/") && !/\.(mp3|m4a|aac|wav|ogg|opus)$/i.test(file.name)){
      report("Choose an audio recording such as MP3 or M4A.");return;
    }
    resetRecording();
    const url=URL.createObjectURL(file);
    customUrl.current=url;
    setCustomName([file.name,file.size,file.lastModified].join(":"));
    setCustomAudio(url);
    report("New recording loaded. Timing is an estimate until you align individual lines.");
  }
  function restoreOriginalRecording(){
    resetRecording();
    setCustomAudio(null);
    setCustomName("");
    report("");
  }
  function saveMarks(next: Marks) {
    setMarks(next);
    setSyncing(false);
    setBrowsing(false);
    report("");
    try { localStorage.setItem(storageKey,JSON.stringify(next)); }
    catch { report("Sync changes apply only until you reload."); }
  }
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(lines.at(-1)?.end ?? 0);
  const [picked, define] = useState("");
  const [spoken, setSpoken] = useState("");
  const [showWords, toggleWords] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const activeWord = picked || spoken;
  const contextual=useMemo(()=>wordLines?.includes(lines[index].text)
    ? {...glossary,...studyWords} : glossary,[glossary,studyWords,wordLines,lines,index]);
  const entries = useMemo(() => [...new Set(lines[index].text.split(/\s+/)
    .filter(token => Object.hasOwn(contextual, token)))], [lines,index,contextual]);
  useEffect(() => {
    const box = panel.current;
    if (!box || mode==="side") return;
    const current = box.querySelector<HTMLElement>("[aria-current]");
    box.scrollTop = current ? Math.max(0,current.offsetTop - box.clientHeight / 2) : 0;
  }, [index, activeWord, showWords, mode]);
  useEffect(()=>{if(mode==="side" && panel.current)panel.current.scrollTop=0;},[index,mode]);
  const first = lines.findIndex(line => line.start !== null);
  const options = useMemo(()=>lines.map((line,i) => line.verse !== lines[i-1]?.verse &&
    <option key={i} value={line.verse}>{verses ? "Verse" : "Line"} {line.verse}</option>),[lines,verses]);
  const timed = useMemo(() => lines.flatMap((line,i)=>line.start === null ? [] : [i]),[lines]);

  useEffect(() => {
    const media = audio.current!;
    const list = paper.current!;
    let frame = 0;
    let highlighted: Element | undefined;
    // Sample the media clock independently of React's progress display.
    function sync() {
      if (readingOpening.current && media.paused) return;
      const t = media.currentTime;
      const loop = loopLine.current;
      if (loop !== null && !media.paused && !media.seeking && t >= lines[loop].end!) {
        media.currentTime = lines[loop].start!;
        return;
      }
      let left = 0, hi = timed.length;
      while (left + 1 < hi) {
        const mid = (left + hi) >>> 1;
        if (lines[timed[mid]].start! <= t) left = mid;
        else hi = mid;
      }
      const lo = timed[left];
      if (t < lines[lo].start!) {
        highlighted?.classList.remove("spoken");
        if (highlighted) setSpoken("");
        highlighted=undefined;
        select(lo);
        return;
      }
      select(lo);
      if (!words) return;
      const word = words[lo].findLastIndex(start => start <= t * 100 + .5);
      const next = word < 0 || t >= lines[lo].end! ? undefined :
        list.children[lo].querySelectorAll("[data-word]")[word];
      if (next !== highlighted || !next?.classList.contains("spoken")) {
        highlighted?.classList.remove("spoken");
        next?.classList.add("spoken");
        setSpoken(next?.getAttribute("data-word") ?? "");
        highlighted = next;
      }
    }
    function tick() {
      sync();
      if (!media.paused) frame = requestAnimationFrame(tick);
    }
    function start() {
      cancelAnimationFrame(frame);
      tick();
    }
    media.addEventListener("play", start);
    media.addEventListener("seeked", sync);
    media.addEventListener("timeupdate", sync);
    start();
    return () => {
      highlighted?.classList.remove("spoken");
      cancelAnimationFrame(frame);
      media.removeEventListener("play", start);
      media.removeEventListener("seeked", sync);
      media.removeEventListener("timeupdate", sync);
    };
  }, [audio, timed, lines, words]);

  useEffect(() => {
    const list = paper.current!;
    const row = list.children[index] as HTMLElement;
    row.setAttribute("aria-current", "true");
    if (mode!=="plain" && follow && !browsing) {
      const top = row.offsetTop + row.offsetHeight / 2 - list.clientHeight * .43;
      const smooth = Math.abs(top - list.scrollTop) < list.clientHeight * 1.6 &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      list.scrollTo({top, behavior: smooth ? "smooth" : "instant"});
    }
    return () => row.removeAttribute("aria-current");
  }, [index, follow, mode, browsing, showWords, drafts]);

  function jump(i: number, resume = playing) {
    const media = audio.current!;
    const silent = lines[i].start === null;
    readingOpening.current = silent;
    loopLine.current = repeat && !silent ? i : null;
    if (silent) setRepeat(false);
    if (!resume || silent) media.pause();
    select(i);
    setBrowsing(false);
    define("");
    setSpoken("");
    paper.current?.querySelector(".spoken")?.classList.remove("spoken");
    if (lines[i].start !== null) {
      media.currentTime = lines[i].start;
      setTime(media.currentTime);
      if (resume && media.paused) play();
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (shortcutHelp) {if (e.key === "Escape") {e.preventDefault();setShortcutHelp(false);}return;}
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target?.closest("input, select, textarea, [contenteditable], audio, video")) return;
      if (target?.closest("button, a, [role=button]") && (e.key === " " || e.key === "Enter")) return;
      const key=e.key.toLowerCase();
      if (e.repeat && !["arrowleft","arrowright","arrowup","arrowdown","+","-","="].includes(key)) return;
      const media=audio.current;
      if (!media) return;
      let handled=true;
      switch(key) {
        case " ": case "k": if(media.paused) play(); else media.pause(); break;
        case "arrowleft": case "arrowright": {
          const amount=key==="arrowleft"?-5:5;
          if(Number.isFinite(media.duration) && media.duration>0) {
            readingOpening.current=false;
            media.currentTime=Math.max(0,Math.min(media.duration,media.currentTime+amount));
            setTime(media.currentTime);
          } else jump(Math.max(0,Math.min(lines.length-1,index+Math.sign(amount))));
          break;
        }
        case "arrowup": jump(Math.max(0,index-1)); break;
        case "arrowdown": jump(Math.min(lines.length-1,index+1)); break;
        case "f": toggleFullscreen();break;
        case "m": media.muted=!media.muted;setMuted(media.muted);break;
        case "[": case "]": {
          const options=[.6,.8,1,1.2,1.5];
          const current=options.reduce((best,value,i)=>Math.abs(value-media.playbackRate)<Math.abs(options[best]-media.playbackRate)?i:best,0);
          const next=options[Math.max(0,Math.min(options.length-1,current+(key==="["?-1:1)))];
          media.playbackRate=next;setSpeed(next);break;
        }
        case "r": {
          if(lines[index].start!==null){loopLine.current=repeat?null:index;setRepeat(!repeat);}
          break;
        }
        case "w": toggleWords(v=>!v);break;
        case "s": setBrowsing(false);setFollow(true);break;
        case "?": setShortcutHelp(true);break;
        default: handled=false;
      }
      if(handled) e.preventDefault();
    }
    document.addEventListener("keydown",onKey);
    return () => document.removeEventListener("keydown",onKey);
  });

  function explore() {
    if (playing && follow) setBrowsing(true);
  }

  function play() {
    const media = audio.current!;
    if (readingOpening.current && media.currentTime > 0) media.currentTime = 0;
    readingOpening.current = false;
    define("");
    void media.play().catch(error => {
      if (error.name !== "AbortError") report("Could not play the recording. Try reloading the page.");
    });
  }

  // Keep the text tree stable while the playback controls update.
  const rows = useMemo(() => lines.map((line, i) => {
    const translation=line.english ?? (drafts && meaning(drafts,line.text));
    return <section key={i} data-line={i}>
      <small>{line.start === null ? "Text only" : verses ? "Verse " + line.verse + " · " + (i+1) : "Line " + (i+1)}
        {line.start !== null && <button className="stamp" aria-label={`Play from line ${i+1}`}>▶ {clock(line.start)}</button>}
        <button type="button" className="flag-line" data-flag-line={"Line "+(i+1)+(line.start===null?"":" · "+clock(line.start))} aria-label={"Flag issue on line "+(i+1)}>⚑ Flag</button>
      </small>
      {mode==="plain" ? <div lang="pa"><WordTokens line={line.text}/></div> : <button lang="pa" data-line={i}>
        {line.text.split(/\s+/).map((token, j) =>
          <span key={j} data-token data-word={(line.tokenIndexes?.includes(j) ?? Object.hasOwn(glossary,token)) ? token : undefined}>{token} </span>)}
      </button>}
      {translation && <p lang="en">{translation}</p>}
    </section>;
  }), [lines, glossary, verses, drafts, mode]);

  return <main className="paath" {...attrs}>
    <header>
      <Link href="/" aria-label="Bani library"><BookOpen aria-hidden="true" /> Library</Link>
      <strong lang="pa">{title}</strong>
      <span>{name}</span>
      {textLink ? <Link href={textLink}>Full text</Link> : <Link href="/import"><Plus size={16}/> Add bani</Link>}
    <ReadingTheme/>
    </header>
    <div className="reader-head">
    {controls}
    <button type="button" className="shortcuts-trigger" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts" onClick={()=>setShortcutHelp(true)}><Keyboard size={17}/> Shortcuts</button>
    <nav>
      {parts}
      {allowLocalRecording && <label className="local-recording">Use my recording
        <input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus" aria-label="Choose your own Jaap Sahib recording" onChange={e=>{
          const file=e.target.files?.[0];if(file)loadLocalRecording(file);e.target.value="";
        }}/>
      </label>}
      {customAudio && <button onClick={restoreOriginalRecording}>Default audio</button>}
      <select aria-label={verses ? "Jump to verse" : "Jump to line"} value={lines[index].verse}
        onChange={e => jump(lines.findIndex(l => l.verse === Number(e.target.value)))}>
        {options}
      </select>
      {english && words && <button aria-pressed={lyrics} onClick={() => {setLyrics(!lyrics); define("");}}>Lyrics</button>}
      <button aria-pressed={follow} onClick={() => {setBrowsing(false); setFollow(!follow);}}>Auto-scroll</button>
      {english && (!verses || allowLocalRecording) && <button aria-pressed={syncing} onClick={()=>{
        audio.current?.pause();
        setSyncing(!syncing);
        report("");
      }}>{syncing ? "Cancel sync" : "Sync lyrics"}</button>}
      {syncing && <span>Choose the line that starts at the paused time.</span>}
      {adjust && Object.keys(marks).length>0 && <button onClick={()=>saveMarks({})}>Reset sync</button>}
      {customAudio && <span className="sync-warning" role="status">Your recording · {Object.keys(marks).length} aligned lines · estimated sync; use Sync lyrics to correct it.</span>}
      <button className="words-toggle" aria-expanded={showWords} aria-controls="meanings"
        onClick={() => toggleWords(!showWords)}>Glossary</button>
    </nav></div>
    <div className={mode==="side" || showWords ? "reading-area expanded" : "reading-area"}>
    <div ref={paper} className={english ? "verses" : "verses original"}
      onWheel={explore} onTouchMove={explore}
      onKeyDown={e => {if (["PageDown","PageUp","Home","End","ArrowUp","ArrowDown"].includes(e.key)) explore();}}
      onClick={e => {
        const target = e.target as HTMLElement;
        if(mode==="plain" || target.closest("[data-flag-line]"))return;
        const row = target.closest("section");
        if (!row) return;
        const i = Number(row.dataset.line);
        if (syncing) {
          const from=original[i].start;
          const to=audio.current!.currentTime;
          const next=from===null ? {} : {...marks,[from]:to};
          if (from===null || !((customAudio && customDuration) ? retimeToDuration(next,end,customDuration) : retime(next,end))) {
            report("Choose a time and line between the existing sync points.");
            setBrowsing(false);
            return;
          }
          readingOpening.current=false;
          if (repeat) loopLine.current=i;
          saveMarks(next);
          return;
        }
        if(mode==="side" && !target.closest(".stamp")){jump(i);return;}
        const word = target.dataset.word;
        if (i >= first && (lyrics || target.closest(".stamp"))) jump(i, true);
        else if (word && (Object.hasOwn(glossary,word) || (wordLines?.includes(lines[i].text) && studyWords?.[word]))) {
          jump(i, false);
          define(word);
        } else jump(i);
      }}>{rows}</div>
    <aside ref={panel} id="meanings" aria-label={mode==="side"?"Line and word meanings":"Word meanings"}>
      {mode==="side" && <LineNote n={index+1} line={lines[index].text} note={lines[index].english ?? (drafts && meaning(drafts,lines[index].text))}/>}
      <div className="glossary-heading">
        <h2>Word meanings</h2>
        <small>Line {index + 1} of {lines.length}</small>
      </div>
      {textLink && <p>Study suggestions from dictionaries and AI. Meanings vary by context.</p>}
      {!!references?.length && <details><summary>Study sources</summary>
        {references.map((url,i)=><p key={url}><a href={url} target="_blank" rel="noreferrer">{i+1}. {new URL(url).hostname}</a></p>)}
      </details>}
      {entries.length === 0 && <p>No glossary matches for this line.</p>}
      {entries.map(word => <button key={word} aria-current={activeWord===word || undefined}
        onClick={() => {
          audio.current?.pause();
          define(word);
        }}>
        <b lang="pa">{word}</b>
        <span>{contextual[word]}</span>
      </button>)}
    </aside>
    </div>
    <footer>
      <audio ref={audio} src={singleSource} preload="metadata" onPlay={() => {setSyncing(false); setPlaying(true); report("");}}
        onPause={() => setPlaying(false)} onError={() => report("Recording unavailable.")}
        onEnded={() => {if (audio.current && loopLine.current !== null) jump(loopLine.current, true);}}
        onLoadedMetadata={e => {
          e.currentTarget.playbackRate = speed;
          if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration);
          if(customAudio){
            setCustomDuration(e.currentTarget.duration);
            try {
              const saved=JSON.parse(localStorage.getItem(storageKey) || "{}");
              if(retimeToDuration(saved,end,e.currentTarget.duration))setMarks(saved);
            }catch{ /* Storage may be unavailable. */ }
            return;
          }
          if (verses && !allowLocalRecording) return;
          try {
            const saved=JSON.parse(localStorage.getItem(storageKey) || "{}");
            if (retime(saved,end)) setMarks(saved);
          } catch { /* Storage may be unavailable. */ }
        }}
        onTimeUpdate={e => setTime(e.currentTarget.currentTime)}>
        {!singleSource && sources.map(src => <source key={src} src={src}/>)}
      </audio>
      {browsing ? <button className="details" onClick={() => setBrowsing(false)}>Back to paath</button> :
        <div className="details">{error || (picked && contextual[picked] && picked+" · "+contextual[picked]) || (index < first ? "Recording begins during line " + (first+1) : [customAudio ? "Your recording" : voice,lines[index].metre].filter(Boolean).join(" · "))}</div>}
      <div className="timeline">{clock(time)}
        <input type="range" aria-label="Seek" min={0} max={duration} step=".01" value={time}
          onChange={e => {
            readingOpening.current = false;
            const t = +e.target.value;
            if (repeat) loopLine.current = Math.max(first, lines.findLastIndex(l => l.start !== null && l.start <= t));
            audio.current!.currentTime = t;
            setTime(t);
            setBrowsing(false);
            define("");
          }}/>
        {clock(duration)}
      </div>
      <div className="transport">
        <select aria-label="Playback speed" value={speed} onChange={e => {const value=+e.target.value;audio.current!.playbackRate=value;setSpeed(value);}}>
          {[.6,.8,1,1.2,1.5].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
        </select>
        <button aria-label="Previous line" disabled={!index} onClick={() => jump(index-1)}><SkipBack/></button>
        <button className="play" aria-label={playing ? "Pause" : "Play"} onClick={() => playing ? audio.current?.pause() : play()}>
          {playing ? <Pause/> : <Play/>}
        </button>
        <button aria-label="Next line" disabled={index===lines.length-1} onClick={() => jump(index+1)}><SkipForward/></button>
        <button aria-pressed={repeat} disabled={lines[index].start === null} onClick={() => {
          loopLine.current = repeat ? null : index;
          setRepeat(!repeat);
        }}>Repeat</button>
      </div>
    </footer>
    {shortcutHelp && <div className="shortcut-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShortcutHelp(false)}}>
      <section className="shortcut-panel" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
        <h2>Keyboard shortcuts</h2>
        <p>Space / K — Play or pause<br/>← / → — Seek 5 seconds<br/>↑ / ↓ — Previous / next line<br/>F — Toggle full screen<br/>Esc — Close shortcuts / exit full screen<br/>M — Mute or unmute ({muted?"muted":"unmuted"})<br/>[ / ] — Playback speed<br/>R — Repeat current line<br/>W — Word meanings<br/>S — Return to synced line<br/>? — Show this guide</p>
        <button type="button" autoFocus onClick={()=>setShortcutHelp(false)}>Close</button>
      </section>
    </div>}
  </main>;
}
