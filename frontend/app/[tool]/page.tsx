import { notFound } from "next/navigation";

import { Studio } from "../../studio/Studio";
import { pages, Page } from "../../studio/pages";

export function generateStaticParams(){
  return pages.filter(tool=>tool!=="brief").map(tool=>({tool}));
}

export default async function ToolPage({params}:{params:Promise<{tool:string}>}){
  const tool=(await params).tool as Page;
  if(!pages.includes(tool)) notFound();
  return <main>
    <Studio initial={tool}/>
  </main>;
}
