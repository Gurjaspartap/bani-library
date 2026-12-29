import Paath from "@/components/paath";
import manifest from "@/public/banis/jaap-sahib/manifest.json";
import lines from "@/public/banis/jaap-sahib/lines.json";
import words from "@/public/banis/jaap-sahib/word-times-cs.json";
import glossary from "@/public/banis/jaap-sahib/glossary.json";

export const metadata = { title: "Jaap Sahib · ਜਾਪੁ ਸਾਹਿਬ" };

export default function JaapSahib() {
  const track = manifest.tracks[0];
  const src = process.env.JAAP_SAHIB_AUDIO_URL?.trim() || track.source;
  return <Paath title="ਜਾਪੁ ਸਾਹਿਬ" name="Jaap Sahib" voice={track.voice}
    lines={lines} words={words} glossary={glossary} allowLocalRecording
    sources={[src]} />;
}
