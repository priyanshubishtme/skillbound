import { useState } from "react";
import { Props, api, Result } from "./state";
import { Verdict } from "./Safety";

export function Build({s}:Props){
  const [name,rename]=useState("my-agent-skill");
  const [decision,decide]=useState("");
  const [accept,confirm]=useState(false);
  const a=s.answers;
  const result=s.result;
  return <>
    <h2>Build your skill.</h2>
    <p>Only original workflows are merged. Other sources appear as references in SOURCES.md.
      If you choose only references, the local task planner supplies the workflow.</p>
    <div className="split reverse">
      <div className="paper">
        <label>Folder name<input value={name} maxLength={60} onChange={e=>rename(e.target.value)}/></label>
        <label>Task<textarea value={a.task} onChange={e=>s.setAnswers({...a,task:e.target.value})}
          placeholder="Describe what the skill should accomplish."/></label>
        <label>What should it never do?<textarea value={a.rule} onChange={e=>s.setAnswers({...a,rule:e.target.value})}/></label>
        {s.approved.length>1 && <label>Resolve overlaps. Which workflow takes priority?
          <textarea value={decision} onChange={e=>decide(e.target.value)}/></label>}
        <button className="button" disabled={!!s.busy||!s.approved.length||s.approved.length>5||!a.task.trim()||
          (s.approved.length>1&&!decision.trim())} onClick={()=>s.run("Building and scanning the final folder…",async()=>{
            if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name))throw Error("Use lowercase letters, digits and single hyphens.");
            confirm(false);s.setResult(undefined);
            s.setResult(await api<Result>("build",{...a,name,resolution:decision,
              tickets:s.approved.map(x=>x.ticket),confirmed:s.accepted},s.key));
          })}>{s.key?"Merge with OpenAI and scan":"Build and scan"}</button>
      </div>
      <aside>
        <h3>Included sources</h3>
        {s.approved.map(row=><p key={row.ticket}>{row.name} · {row.license}</p>)}
        <button className="plain" onClick={()=>s.go("scan")}>Manage scans →</button>
        <p>Choose up to five. Scans expire after one hour.</p>
      </aside>
    </div>
    {result && <>
      <h3>Last scanned build</h3>
      <p>Edits above require a new build. The download contains exactly this preview.</p>
      <pre>{result.body}{"\n\n"}{result.sources}</pre>
      <Verdict key={result.ticket} report={result.report}/>
      {result.report.score<30 && <a className="plain" download="assistant-prompt.txt" href={"data:text/plain;charset=utf-8,"+encodeURIComponent("Use the following workflow for this task. Ask if any step conflicts with my constraints.\n\n"+result.body)}>Save a paste-in assistant prompt</a>}
      {result.report.score>=30 && result.report.score<70 &&
        <label><input type="checkbox" checked={accept} onChange={e=>confirm(e.target.checked)}/> I accept this build’s medium risk.</label>}
      <div className="toolbar">
        <button className="button" disabled={!!s.busy||result.report.score>=70||(result.report.score>=30&&!accept)}
          onClick={()=>s.run("Preparing download…",async()=>{
            const data=await api<{archive:string}>("download",{ticket:result.ticket,confirmed:accept});
            const link=document.createElement("a"); link.href="data:application/zip;base64,"+data.archive;
            link.download=result.body.split("\n")[1].slice(6)+".zip";link.click();
          })}>Download ZIP ↓</button>
        {result.report.score<70 && <button className="chip" onClick={()=>s.go("test")}>Test this skill →</button>}
      </div>
      <p>Extract the folder in your project under .claude/skills/ for Claude Code, .agents/skills/ for Codex or .cursor/skills/ for Cursor.</p>
    </>}
  </>;
}
