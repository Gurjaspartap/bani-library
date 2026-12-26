"use client";

import { useEffect, useRef, useState } from "react";
import {useExclusiveAudio} from "./use-exclusive-audio";
import { activeLine, type BaniLine, type BaniProject, type Cue } from "@/lib/bani";

export default function Reader() {
  const player = useExclusiveAudio();
  const audioUrl = useRef<string | null>(null);
  const [title, setTitle] = useState("Untitled bani");
  const [lines, setLines] = useState<BaniLine[]>([]);
  const [cues, setCues] = useState<Cue[]>([]);
  const [source, setSource] = useState("");
  const [fileName, setFileName] = useState("");
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState<string>();
  const [follow, setFollow] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => () => { if (audioUrl.current) URL.revokeObjectURL(audioUrl.current); }, []);
  useEffect(() => {
    if (follow && active) document.getElementById(`line-${active}`)?.scrollIntoView({ block: "center" });
  }, [active, follow]);

  async function importText(file: File) {
    try {
      const text = await file.text();
      const parsed = text.replace(/^\uFEFF/, "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      if (!parsed.length) throw new Error("The text file is empty.");
      player.current?.pause();
      setLines(parsed.map((text, index) => ({ id: String(index + 1), text })));
      setTitle(file.name.replace(/\.[^.]+$/, ""));
      setCues([]); setSelected(0); setActive(undefined);
      setMessage("Text loaded. Play your recording and mark each line when it begins.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not read this file."); }
  }

  function importAudio(file: File) {
    player.current?.pause();
    if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
    audioUrl.current = URL.createObjectURL(file);
    setSource(audioUrl.current); setFileName(file.name);
    setCues([]); setActive(undefined); setSelected(0);
    setMessage("Recording loaded. Timings reset because each recording needs its own alignment.");
  }

  function markStart() {
    const audio = player.current;
    const line = lines[selected];
    if (!audio || !line || audio.readyState < 1) return;
    const start = audio.currentTime;
    const previousIds = new Set(lines.slice(0, selected).map(item => item.id));
    const previous = cues.filter(cue => previousIds.has(cue.lineId));
    if (previous.some(cue => cue.start >= start)) {
      setMessage("This time is before an earlier line. Seek forward or select an earlier line to correct its timing."); return;
    }
    const next = [...previous, { lineId: line.id, start }];
    setCues(next); setActive(activeLine(next, start));
    setSelected(Math.min(selected + 1, lines.length - 1));
    setMessage(`Marked line ${selected + 1} at ${start.toFixed(2)} seconds. Export to keep your work.`);
  }

  function exportProject() {
    const project: BaniProject = { version: 1, title, lines, recording: { fileName, cues } };
    const url = URL.createObjectURL(new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = "bani-project.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Exported. Keep the original audio file; audio is not included in the JSON.");
  }

  async function importProject(file: File) {
    try {
      const data = JSON.parse(await file.text()) as BaniProject;
      if (data.version !== 1 || typeof data.title !== "string" || !Array.isArray(data.lines) || !data.lines.length ||
          !data.lines.every(line => typeof line.id === "string" && typeof line.text === "string") ||
          new Set(data.lines.map(line => line.id)).size !== data.lines.length ||
          typeof data.recording?.fileName !== "string" || !Array.isArray(data.recording.cues)) throw new Error("Invalid project file.");
      const positions = new Map(data.lines.map((line, index) => [line.id, index]));
      let lastTime = -1;
      let lastPosition = -1;
      for (const cue of data.recording.cues) {
        const position = positions.get(cue.lineId);
        if (position === undefined || position <= lastPosition || !Number.isFinite(cue.start) || cue.start < 0 || cue.start <= lastTime) throw new Error("Invalid project timings.");
        lastTime = cue.start; lastPosition = position;
      }
      if (data.recording.fileName !== fileName || !source) {
        setMessage(`Choose the original recording (${data.recording.fileName || "audio file"}) first, then open this project again.`); return;
      }
      player.current?.pause();
      setTitle(data.title); setLines(data.lines); setCues(data.recording.cues);
      setSelected(0); setActive(undefined); setMessage("Project restored. Play the recording to follow the timed lines.");
    } catch { setMessage("Could not open project. Choose a valid exported Bani Reader JSON file."); }
  }

  return <main className="reader-shell">
    <header><p className="eyebrow">BANI READER · FIRST STEP</p><h1>Read. Listen. Follow.</h1><p>Bring your bani text and recording together, one line at a time.</p></header>
    <section className="setup" aria-label="Import bani">
      <label>Bani title<input value={title} onChange={event => setTitle(event.target.value)} /></label>
      <label>1. Text file<input type="file" accept=".txt,text/plain" onChange={event => { const file = event.target.files?.[0]; if (file) void importText(file); event.target.value = ""; }} /><small>UTF-8 text, one reading line per row.</small></label>
      <label>2. Audio file<input type="file" accept="audio/*" onChange={event => { const file = event.target.files?.[0]; if (file) importAudio(file); event.target.value = ""; }} /><small>Files stay on this device. Nothing is uploaded.</small></label>
    </section>
    <div className="toolbar"><label><input type="checkbox" checked={follow} onChange={event => setFollow(event.target.checked)} /> Follow audio</label><label>Open project <input type="file" accept=".json,application/json" onChange={event => { const file = event.target.files?.[0]; if (file) void importProject(file); event.target.value = ""; }} /></label><button disabled={!lines.length} onClick={exportProject}>Export project</button></div>
    <section className="paper" aria-label={title}><h2>{title}</h2>
      {!lines.length ? <div className="empty"><span>ੴ</span><h3>Your reading space</h3><p>Choose a text file above to begin.</p></div> : <ol>{lines.map((line, index) => <li key={line.id} id={`line-${line.id}`} className={active === line.id ? "current" : ""}>
        <button aria-pressed={selected === index} onClick={() => { setSelected(index); const cue = cues.find(cue => cue.lineId === line.id); if (cue && player.current) { player.current.currentTime = cue.start; setActive(line.id); } }}><small>{index + 1} {cues.some(cue => cue.lineId === line.id) ? "· timed" : ""}</small><span>{line.text}</span></button>
      </li>)}</ol>}
    </section>
    <section className="player" aria-label="Playback and alignment">
      <audio ref={player} src={source || undefined} controls preload="metadata" onTimeUpdate={event => setActive(activeLine(cues, event.currentTarget.currentTime))} onSeeked={event => setActive(activeLine(cues, event.currentTarget.currentTime))} onError={() => setMessage("Could not play this recording. Try a format supported by your browser, such as MP3.")} />
      <div className="toolbar"><span>{lines.length ? `Next mark: line ${selected + 1} · ${cues.length}/${lines.length} timed` : "Import text and audio to begin"}</span><button disabled={!source || !lines.length} onClick={markStart}>Mark line start</button></div>
      <p role="status">{message || "Play the recording and press Mark line start as each selected line begins. Click a line to select or revisit it."}</p><small>This first version keeps work in memory. Export before refreshing or leaving.</small>
    </section>
  </main>;
}
