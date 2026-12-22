import {useState} from "react";
import {Book,StudioState,api} from "./state";

type Copy={text:string;archive:string;license:string};

export function Instructions({book,s}:{book:Book;s:StudioState}){
  const [copy,show]=useState<Copy>();
  const [error,warn]=useState("");
  const [expanded,expand]=useState(false);
  const blocked=s.scans.some(r=>r.name===book.name&&r.report.score>=70);
  return <details className="instructions">
    <summary>Use or download · {book.name}</summary>
    {blocked?<p>A high-risk report blocks this shortcut.</p>:<>
      <p>Preview the exact SKILL.md and check reuse terms. This step does not scan the skill or run its code.</p>
      {!copy&&<button className="chip" disabled={!!s.busy} onClick={()=>s.run("Checking reuse terms…",async()=>{
        warn("");
        try{show(await api<Copy>("instructions",{key:book.id,url:book.url||""}))}
        catch(e){warn(e instanceof Error?e.message:"Cannot open source.")}
      })}>Preview without scanning</button>}
      {error&&<p role="alert">{error}</p>}
      {copy&&<>
        <div className="file-reader">
          <div className="brief-row"><b>SKILL.md</b>
            <button className="plain" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?"Collapse":"Expand"}</button>
          </div>
          <small>{copy.text.split("\n").length} lines · {copy.license}</small>
          <pre tabIndex={0} data-expanded={expanded} aria-label="Skill instructions">{copy.text}</pre>
        </div>
        <div className="toolbar">
          <a className="chip" onClick={()=>window.dispatchEvent(new CustomEvent("skill-download",{detail:book}))} download={copy.archive?"instructions.zip":"SKILL.md"}
            href={copy.archive?"data:application/zip;base64,"+copy.archive:"data:text/markdown;charset=utf-8,"+encodeURIComponent(copy.text)}>
            {copy.archive?"Download with notices ↓":"Download SKILL.md ↓"}</a>
          {!copy.archive&&<button className="plain" onClick={e=>{e.currentTarget.closest("dialog")?.close();s.setTemplate(copy.text);s.go("brief")}}>Use in prompt editor →</button>}
        </div>
        <p>Review the instructions and keep license notices with the file. For Codex, save it as <code>.agents/skills/{book.name}/SKILL.md</code> in your project. Check the source for required scripts or assets.</p>
      </>}
      {book.url&&<a className="plain" href={book.url} target="_blank" rel="noreferrer">Open publisher page ↗</a>}
    </>}
  </details>
}
