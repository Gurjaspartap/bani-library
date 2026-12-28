import {Suspense} from "react";
import { notFound } from "next/navigation";
import {library} from "@/lib/library";
import Pages from "@/components/pages";
import "../../library.css";

export function generateStaticParams(){
  return library.slice(1).map(({slug})=>({slug}));
}
export default function ReaderPage({params}:{params:Promise<{slug:string}>}){return <Suspense fallback={<main>Opening bani…</main>}><Reader params={params}/></Suspense>}
async function Reader({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const item=library.slice(1).find(b=>b.slug===slug);
  if(!item) notFound();
  return <Pages key={slug} item={item}/>;
}
