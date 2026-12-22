import { notFound } from "next/navigation";

import {brand} from "../../config/brand";
import {toolHeading} from "../../studio/pages";
import { Studio } from "../../studio/Studio";
import { pages, Page } from "../../studio/pages";

export function generateStaticParams(){
  return pages.filter(tool=>tool!=="brief").map(tool=>({tool}));
}

export async function generateMetadata({params}:{params:Promise<{tool:string}>}){
  const tool=(await params).tool as Page;
  if(!pages.includes(tool))notFound();
  return {title:toolHeading(tool)+" · "+brand.name};
}

export default async function ToolPage({params}:{params:Promise<{tool:string}>}){
  const tool=(await params).tool as Page;
  if(!pages.includes(tool)) notFound();
  return <main>
    <Studio initial={tool}/>
  </main>;
}
