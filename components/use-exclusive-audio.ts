import {useLayoutEffect, useRef} from "react";

let active: HTMLAudioElement | null = null;

export function useExclusiveAudio() {
  const ref = useRef<HTMLAudioElement>(null);
  useLayoutEffect(() => {
    // Capture the element before React detaches its ref or hides a cached route.
    const audio = ref.current;
    if (!audio) return;
    function claim() {
      if (audio!.paused) return;
      if (active !== audio) active?.pause();
      active = audio;
    }
    function stop() {
      audio!.pause();
      if (active === audio) active = null;
    }
    audio.addEventListener("play", claim);
    window.addEventListener("pagehide", stop);
    return () => {
      audio.removeEventListener("play", claim);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  return ref;
}
