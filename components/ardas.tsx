"use client";

import {useEffect,useRef,useState} from "react";
import {Volume2,X,Square,ExternalLink} from "lucide-react";
import {useExclusiveAudio} from "./use-exclusive-audio";

export default function Ardas({close}:{close:()=>void}){
  const modal=useRef<HTMLDialogElement>(null);
  const audio=useExclusiveAudio();
  const speech=useRef<SpeechSynthesisUtterance|null>(null);
  const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
  const [choice,choose]=useState("");
  const [text,write]=useState("");
  const [speaking,setSpeaking]=useState(false);
  const [message,report]=useState("");
  const [file,load]=useState("");
  const language=/[\u0a00-\u0a7f]/.test(text)?"pa":/[\u0900-\u097f]/.test(text)?"hi":"en";
  const voice=voices.find(v=>v.voiceURI===choice)||voices.find(v=>v.lang.split(/[-_]/)[0]===language);
  function stop(){
    if(speech.current){
      speech.current=null;
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }
  useEffect(()=>{
    const dialog=modal.current!;
    dialog.showModal();
    const synth=window.speechSynthesis;
    function refresh(){
      setVoices(synth.getVoices().filter(v=>v.localService && /^(pa|hi|en)(-|_|$)/i.test(v.lang)));
    }
    if(synth){refresh();synth.addEventListener("voiceschanged",refresh);}
    window.addEventListener("pagehide",stop);
    return ()=>{
      synth?.removeEventListener("voiceschanged",refresh);
      window.removeEventListener("pagehide",stop);
      if(speech.current){speech.current=null;synth.cancel();}
      dialog.close();
    };
  },[]);
  useEffect(()=>()=>{if(file)URL.revokeObjectURL(file);},[file]);
  function speak(){
    if(!voice||!text.trim())return;
    audio.current?.pause();
    const line=new SpeechSynthesisUtterance(text.trim());
    speech.current=line;
    line.voice=voice;
    line.lang=voice.lang;
    line.rate=0.88;
    function finish(error=false){
      if(speech.current!==line)return;
      speech.current=null;
      setSpeaking(false);
      report(error?"Could not play this voice. Try another installed voice.":"");
    }
    line.onend=()=>finish();
    line.onerror=()=>finish(true);
    report("");
    setSpeaking(true);
    try{window.speechSynthesis.speak(line);}catch{finish(true);}
  }
  return <dialog ref={modal} className="ardas" aria-labelledby="ardas-title" onCancel={close}>
    <div className="ardas-top"><h2 id="ardas-title">Ardas · ਅਰਦਾਸ</h2>
      <button aria-label="Close Ardas" onClick={close}><X size={20}/></button></div>
    <a href="https://play.sikhnet.com/track/nitnem-ardas" onClick={()=>{stop();audio.current?.pause();}} target="_blank" rel="noreferrer">Listen to Nitnem Ardas on SikhNet <ExternalLink size={15}/></a>
    <label className="recording">Or play your own recording
      <input type="file" accept="audio/*" onChange={e=>{
        const track=e.target.files?.[0];
        if(track){report("");load(URL.createObjectURL(track));}
      }}/>
    </label>
    <audio hidden={!file} controls src={file||undefined} ref={audio} onPlay={stop}
      onError={()=>{if(file)report("This recording could not be played. Try another audio file.");}}/>
    <label htmlFor="request">Your personal Ardas</label>
    <p>Write your own request separately from the formal Ardas. It stays on this device and clears when you close this panel.</p>
    <textarea id="request" rows={4} maxLength={800} value={text} spellCheck={false} autoComplete="off"
      placeholder="ਆਪਣੀ ਅਰਦਾਸ ਲਿਖੋ… · Write your prayer here" onChange={e=>{stop();report("");write(e.target.value);}}/>
    <label htmlFor="voice">On-device voice</label>
    <select id="voice" value={choice} onChange={e=>{stop();report("");choose(e.target.value);}}>
      <option value="">Automatic · {language==="pa"?"Punjabi":language==="hi"?"Hindi":"English"}</option>
      {voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}
    </select>
    <p role="status">{message||(!voice?"No matching local voice. Install a voice for this language or choose an available voice.":"Pronunciation may vary. Listening does not check off Ardas.")}</p>
    <div className="ardas-actions">
      <button disabled={!speaking&&(!text.trim()||!voice)} onClick={speaking?stop:speak}>
        {speaking?<><Square size={16}/> Stop</>:<><Volume2 size={18}/> Speak my Ardas</>}
      </button>
      <button onClick={()=>{stop();write("");report("");}}>Clear</button>
    </div>
  </dialog>;
}
