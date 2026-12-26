import { notFound } from "next/navigation";
import TrackReader from "@/components/track-reader";
import { audioUrl } from "@/lib/audio";
import { library } from "@/lib/library";
import "../../library.css";

export function generateStaticParams(){
  return library.slice(1).map(({slug})=>({slug}));
}
export default async function Listen({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const item=library.find(b=>b.slug===slug);
  if(!item?.audio || slug==="jaap-sahib") notFound();
  return <TrackReader key={slug} item={item} base={audioUrl("")}/>;
}
