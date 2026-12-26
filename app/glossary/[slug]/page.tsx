import {notFound} from "next/navigation";
import {library} from "@/lib/library";
import Glossary from "@/components/glossary";
import "../../library.css";

export function generateStaticParams(){
  return library.map(({slug})=>({slug}));
}
export default async function Page({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const item=library.find(b=>b.slug===slug);
  if(!item) notFound();
  return <Glossary item={item} key={slug}/>;
}
