"use client";

import { useRef, useState } from "react";
import { Check, Palette, X } from "lucide-react";

const themes = ["Midnight", "Parchment", "Forest", "Daylight", "Plum", "Black"];

export default function ReadingTheme() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState("Midnight");
  const [temporary, setTemporary] = useState(false);

  function choose(theme: string) {
    document.documentElement.setAttribute("data-reading", theme);
    setActive(theme);
    try {
      localStorage.setItem("bani.theme", theme);
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }

  return (
    <>
      <button type="button" className="theme-trigger" title="Reading theme"
        aria-label="Reading theme" aria-haspopup="dialog"
        onClick={() => {
          const theme = document.documentElement.dataset.reading || "";
          setActive(themes.includes(theme) ? theme : "Midnight");
          dialog.current?.showModal();
        }}>
        <Palette size={18} aria-hidden="true"/><span>Theme</span>
      </button>
      <dialog className="reading-themes" aria-label="Reading theme" ref={dialog}>
        <button type="button" className="theme-close" aria-label="Close themes"
          onClick={() => dialog.current?.close()}><X size={20}/></button>
        <h2>Reading theme</h2>
        <div className="theme-grid">
          {themes.map(theme => (
            <button type="button" key={theme} data-reading={theme}
              aria-label={theme} aria-pressed={active === theme}
              onClick={() => choose(theme)}>
              <span lang="pa">ਸ੍ਰੀ ਦਸਮ ਗ੍ਰੰਥ</span>
              <span>{theme}{active === theme && <Check size={17}/>}</span>
            </button>
          ))}
        </div>
        <p role="status">{temporary ? "Storage unavailable. This choice lasts until you reload." : "Your choice is saved in this browser."}</p>
        <button type="button" className="theme-done" onClick={() => dialog.current?.close()}>Done</button>
      </dialog>
    </>
  );
}
