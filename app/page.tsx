import Nitnem from "@/components/nitnem";
import ReadingTheme from "@/components/ReadingTheme";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import Catalog from "@/components/catalog";
import { library } from "@/lib/library";
import "./library.css";

export const metadata = {title:"Sri Dasam Granth Sahib · Bani library"};

export default function Home(){
  return <main className="library">
    <div className="inner">
      <nav><span><BookOpen/> Bani library</span>
        {process.env.NODE_ENV==="development" && <Link href="/manage">Manage files</Link>}
        <Link href="/import">+ Add bani</Link><ReadingTheme/></nav>
      <header><div lang="pa">ਸ੍ਰੀ ਦਸਮ ਗ੍ਰੰਥ ਸਾਹਿਬ</div><h1>Sri Dasam Granth Sahib</h1></header>
      <Nitnem/>
      <p className="intro">Estimated highlights follow the recording’s pace and pauses. They can drift from the spoken words. Glossary counts show available meanings out of distinct word forms.</p>
      <Catalog items={library}/>
      <footer>Text from the <a href="https://github.com/harpreetkhalsagtbit/dasamgranth-unicode-scrapped-data">Unicode transcription</a>. Some lines may appear out of order.
        Recitations by Bhagat Ji, Baba Bhag Singh and Kabaal Singh. Additional audio from <a href="https://gurmatveechar.com/audio.php?f=%2FGurbani_Ucharan%2FKabaal_Singh_%28Hazoor_Sahib_wale%29%2FSri_Dasam_Granth_Sahib_%28Hazoor_Sahib_Bir%29&q=f">Gurmat Veechar</a>.
        Study suggestions include AI drafts and entries adapted from <a href="https://kaikki.org/dictionary/Punjabi/index.html">Wiktionary via Kaikki</a> under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
      </footer>
    </div>
  </main>;
}
