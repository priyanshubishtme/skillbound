import {useState} from "react";
import {Book,StudioState,api} from "./state";

type Copy={text:string;archive:string;license:string};

export function Instructions({book,s}:{book:Book;s:StudioState}){
  const [copy,show]=useState<Copy>();
  const [error,warn]=useState("");
  const blocked=s.scans.some(r=>r.name===book.name&&r.report.score>=70);
  return <details className="instructions">
    <summary>Use or download · {book.name}</summary>
    {blocked?<p>A high-risk report blocks this shortcut.</p>:<>
      <p>Instructions only. Review before installing. Supporting files and tools may be needed.</p>
      {!copy&&<button className="chip" disabled={!!s.busy} onClick={()=>s.run("Checking reuse terms…",async()=>{
        warn("");
        try{show(await api<Copy>("instructions",{key:book.id,url:book.url||""}))}
        catch(e){warn(e instanceof Error?e.message:"Cannot open source.")}
      })}>Preview without scanning</button>}
      {error&&<p role="alert">{error}</p>}
      {copy&&<>
        <small>UNSCANNED COPY · {copy.license}</small>
        <pre>{copy.text}</pre>
        <div className="toolbar">
          <a className="chip" download={copy.archive?"instructions.zip":"SKILL.md"}
            href={copy.archive?"data:application/zip;base64,"+copy.archive:"data:text/markdown;charset=utf-8,"+encodeURIComponent(copy.text)}>
            {copy.archive?"Download with notices ↓":"Download SKILL.md ↓"}</a>
          {!copy.archive&&<button className="plain" onClick={()=>{s.setTemplate(copy.text);s.go("brief")}}>Use in prompt editor →</button>}
        </div>
        <p>Read SKILL.md first. Keep any notices with the file. For Codex, place the reviewed file in .agents/skills/{book.name}/ inside your project.</p>
      </>}
      {book.url&&<a className="plain" href={book.url} target="_blank" rel="noreferrer">Open publisher page ↗</a>}
    </>}
  </details>
}
