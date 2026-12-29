import Paath from "@/components/paath";
import { audioUrl } from "@/lib/audio";
import lines from "@/public/banis/jaap-sahib/lines.json";
import words from "@/public/banis/jaap-sahib/word-times-cs.json";
import glossary from "@/public/banis/jaap-sahib/glossary.json";

export const metadata = { title: "Jaap Sahib · ਜਾਪੁ ਸਾਹਿਬ" };

export default function JaapSahib() {
  return <Paath title="ਜਾਪੁ ਸਾਹਿਬ" name="Jaap Sahib" voice="Bhagat Ji"
    lines={lines} words={words} glossary={glossary} allowLocalRecording
    sources={["paath-v1.m4a", "jaap-sahib.mp3"].map(audioUrl)} />;
}
