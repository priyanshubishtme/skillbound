import { notFound } from "next/navigation";
import { Logo } from "../../components/Identity";
import { Studio } from "../../studio/Studio";
import { pages, Page } from "../../studio/pages";

export function generateStaticParams(){
  return pages.map(tool=>({tool}));
}

export default async function ToolPage({params}:{params:Promise<{tool:string}>}){
  const tool=(await params).tool as Page;
  if(!pages.includes(tool)) notFound();
  return <main>
    <div className="standalone"><Logo/><a href="/">Home</a></div>
    <Studio initial={tool}/>
  </main>;
}

