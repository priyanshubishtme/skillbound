import {useState} from "react";

export function saveDocument(name:string,text:string,type:string){
  const href=URL.createObjectURL(new Blob([text],{type:type+";charset=utf-8"}));
  const link=document.createElement("a");
  link.href=href;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(href),30000)
}

export function DocumentExport({data,markdown,name,ready}:{data:object;markdown:string;name:string;ready:boolean}){
  const [json,mode]=useState(true);
  const [message,status]=useState("");
  const text=json?JSON.stringify(data,null,2):markdown;
  const extension=json?"json":"md";
  return <section className="document paper">
    <small>FILE PREVIEW　/　{name}.{extension}</small>
    <div className="toolbar">
      <button className="chip" aria-pressed={json} onClick={()=>{mode(true);status("")}}>JSON</button>
      <button className="chip" aria-pressed={!json} onClick={()=>{mode(false);status("")}}>Markdown</button>
    </div>
    <pre tabIndex={0} data-lenis-prevent>{text}</pre>
    <div className="toolbar">
      <button className="button" disabled={!ready} onClick={()=>saveDocument(name+"."+extension,text,json?"application/json":"text/markdown")}>
        Download .{extension} ↓</button>
      <button className="plain" disabled={!ready} onClick={async()=>{
        try{await navigator.clipboard.writeText(text);status("Copied")}
        catch{status("Select the preview text to copy it.")}
      }}>Copy file contents</button>
      <span aria-live="polite">{message}</span>
    </div>
    {!ready&&<p>Fill in the required fields to download.</p>}
  </section>
}
