import {SourcePicker} from "./Matches";
import { useState } from "react";
import { Props, api, Result, Scan, Answers } from "./state";
import { Inspector } from "./Inspector";
import { Verdict } from "./Safety";

function ranked(row:Scan,a:Answers){
  const words=new Set((a.task+" "+a.focus+" "+a.output).toLowerCase().match(/\w{4,}/g));
  function relevance(text:string){
    const tokens=new Set(text.toLowerCase().match(/\w{4,}/g));
    return [...tokens].filter(t=>words.has(t)).length*5+
      Number(["check","review","test","ensure","verify"].some(t=>tokens.has(t)));
  }
  return row.parts.map(part=>({...part,weight:relevance(part.title+" "+part.text)}))
    .sort((x,y)=>y.weight-x.weight);
}

export function Build({s}:Props){
  const [name,rename]=useState("my-agent-skill");
  const [includeTests,addTests]=useState(false);
  const [decision,decide]=useState("");
  const [accept,confirm]=useState(false);
  const [chosen,select]=useState<Record<string,string[]>>({});
  const [skipped,skip]=useState<string[]>([]);
  const a=s.answers;
  const result=s.result;
  const active=s.approved.filter(r=>!skipped.includes(r.ticket));
  const picks=Object.fromEntries(active.map(row=>[row.report.hash,
    chosen[row.ticket]??ranked(row,a).slice(0,3).map(p=>p.id)]));

  const disabled=!!s.busy||active.length>5||!a.task.trim()||(active.length>1&&!decision.trim());
  const signature=JSON.stringify([s.attachment,a,name,includeTests,decision,picks,active.map(r=>r.ticket)]);
  const [last,remember]=useState("");
  const fresh=!!result&&last===signature;
  function assemble(){
    s.run("Building and scanning the final folder…",async()=>{
      if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name))throw Error("Use lowercase letters, digits and single hyphens.");
      confirm(false);s.setResult(undefined);
      s.setResult(await api<Result>("build",{...a,...(s.attachment?{[s.attachment.kind]:s.attachment.text}:{}),name,includeTests,resolution:decision,chosen:picks,
        tickets:active.map(x=>x.ticket),confirmed:s.accepted},s.key));
      remember(signature);
      requestAnimationFrame(()=>document.getElementById("output")?.scrollIntoView());
    });
  }
  return <>
    <h2 className="build-title">Build an installable skill</h2>
    <div className="paper build-start">
        <label>Task<textarea maxLength={900} value={a.task} onChange={e=>s.setAnswers({...a,task:e.target.value})}
          placeholder="Describe what the skill should accomplish."/></label>
        <label>Folder name<input value={name} maxLength={60} onChange={e=>rename(e.target.value)}/></label>
    </div>
    {s.attachment&&<section className="paper attached-document">
      <small>INCLUDED IN THE ZIP</small>
      <h3>{s.attachment.kind==="designBrief"?"Design brief":"Prompt template"}</h3>
      <p>This copy travels with the skill and goes through the final scan. To update it, send a new copy from the editor.</p>
      <details><summary>Read attached file</summary><pre>{s.attachment.text}</pre></details>
      <div className="toolbar">
        <button className="chip" onClick={()=>s.go(s.attachment!.kind==="designBrief"?"design":"prompts")}>Return to editor</button>
        <button className="plain" onClick={()=>s.attach(undefined)}>Remove file</button>
      </div>
    </section>}
    <div className="toolbar">
      <button className="button" disabled={disabled} onClick={assemble}>{s.key?"Refine draft and check →":"Generate checked ZIP →"}</button>
      <button className="chip" onClick={()=>{
        const picker=document.querySelector<HTMLElement>(".picker");
        picker?.querySelector("input")?.focus({preventScroll:true});
        picker?.scrollIntoView({block:"start"});
      }}>Import a skill ↓</button>
      {result&&<button className="chip" onClick={()=>document.getElementById("output")?.scrollIntoView()}>Review last output ↓</button>}
      <details><summary>What gets built?</summary><p>Your task, rules and selected steps become SKILL.md. The builder records credits, checks the resulting folder and offers the ZIP after review.</p></details>
    </div>
    <div className="status-strip">
      <div><small>01　TASK</small><b>{a.task.trim()?"Draft ready":"Describe your goal"}</b></div>
      <div><small>02　INPUTS</small><b>{active.length?active.map(r=>r.name).join(" + "):"Your instructions"}</b></div>
      <div><small>03　COMPOSE</small><b>{active.length>1&&!decision.trim()?"Set priority":fresh?"Scanned":disabled?"Drafting":"Ready to build"}</b></div>
      <div><small>04　RESULT</small><b>{fresh?result.report.score>=70?"Blocked":result.report.score>=30?"Review risk":"Download or test":result?"Previous version":"Awaiting build"}</b></div>
    </div>
    {disabled&&!s.busy&&<p role="note">{!a.task.trim()?"Describe your task to enable generation.":active.length>5?"Deselect sources until five remain.":"Choose which workflow takes priority."}</p>}
    {!a.task&&<div className="toolbar">
      <button className="chip" onClick={()=>{rename("bakery-block-theme");addTests(true);s.setAnswers({...a,task:"Create a responsive WordPress bakery block theme with editable core blocks.",workflow:"Include style.css, theme.json and templates/index.html. Add the hero, three products and contact block.",checks:"Check keyboard controls and widths of 375, 774 and 1440 pixels.",output:"Block theme files"})}}>Start WordPress example</button>
      <button className="chip" onClick={()=>s.go("design")}>Plan a website →</button>
      <button className="chip" onClick={()=>s.go("research")}>Start from a research plan →</button>
    </div>}
    <div className="split reverse">
      <div className="paper">
        <small>01　YOUR DRAFT</small>
        {s.approved.length>0&&<div className="toolbar">
          <button className="chip" aria-pressed={!active.length} onClick={()=>skip(s.approved.map(r=>r.ticket))}>Use my instructions only</button>
          <button className="chip" aria-pressed={active.length===s.approved.length} onClick={()=>skip([])}>Include all approved</button>
        </div>}
        <h3>{active.length?"Combine "+active.length+" source"+(active.length===1?"":"s"):"Instructions and limits"}</h3>
        <label>What should it never do?<textarea maxLength={900} value={a.rule} onChange={e=>s.setAnswers({...a,rule:e.target.value})}/></label>
        <label>Expected output<input maxLength={500} value={a.output} placeholder="A checklist with priorities"
          onChange={e=>s.setAnswers({...a,output:e.target.value})}/></label>
        <label>How should the agent work?<textarea rows={4} maxLength={900}
          placeholder="List any steps you want the agent to follow." value={a.workflow}
          onChange={e=>s.setAnswers({...a,workflow:e.target.value})}/></label>
        <details className="build-criteria" open={!!s.attachment}>
          <summary>Audience and acceptance checks</summary>
          <label>Audience<input maxLength={900} value={a.audience} onChange={e=>s.setAnswers({...a,audience:e.target.value})}/></label>
          <label>What counts as done?<textarea maxLength={900} value={a.checks} onChange={e=>s.setAnswers({...a,checks:e.target.value})}/></label>
        </details>
        <div className="draft-note"><small>LIVE OUTLINE</small><h3>{name}/SKILL.md</h3>
          <p>{a.task||"Describe a task to start your draft."}</p>
          <p>{a.workflow||"Confirm inputs → complete task → verify result"}</p>
          <b>{active.length} sources · {Object.values(picks).flat().length} licensed passages</b></div>
        {active.map(row=>{
          const ids=picks[row.report.hash];
          const parts=ranked(row,a);
          return <section className="extract" key={row.ticket}>
            <h3>{row.name}</h3>
            <small>{row.license} · {row.source}</small>
            {row.source==="Original" ? <p>{row.workflow||"Original workflow included."}</p> :
              !parts.length ? <p>Reference only. No supported grant with eligible passages was found.</p> :
              <>
                <p>{ids.length} of {parts.length} passages selected · up to 8</p>
                <div className="passages" data-lenis-prevent>
                  {parts.map(part=><label key={part.id}>
                    <input type="checkbox" checked={ids.includes(part.id)} disabled={!ids.includes(part.id)&&ids.length>=8}
                      onChange={e=>select({...chosen,[row.ticket]:e.target.checked?[...ids,part.id]:ids.filter(id=>id!==part.id)})}/>
                    <span><small>{part.title} · Line {part.id}</small>{part.text}</span>
                  </label>)}
                </div>
                <button className="plain" onClick={()=>select({...chosen,[row.ticket]:ids.length?[]:parts.slice(0,3).map(p=>p.id)})}>
                  {ids.length?"Clear selection":"Select top matches"}</button>
              </>}
          </section>;
        })}
        {active.length>1 && <label>When instructions overlap, which should take priority?
          <button type="button" className="chip" onClick={()=>decide("Prioritize "+active[0].name+" for the primary task. Apply the other sources as checks only where compatible with my rules.")}>Use {active[0].name} first</button>
          <textarea value={decision} onChange={e=>decide(e.target.value)} placeholder="Prioritize the first workflow and use the second for review."/></label>}
        {!active.length && <p>Only your instructions and the built-in planning workflow will be used.</p>}
        {active.length>5 && <p>Choose up to five sources.</p>}
        {active.length>1&&!decision.trim()&&<p>Choose a priority above to enable the build.</p>}
        <label><input type="checkbox" checked={includeTests} onChange={e=>addTests(e.target.checked)}/>
          Include a personalized TESTS.md in the scanned ZIP</label>
        <button className="button" disabled={disabled} onClick={assemble}>{s.key?"Refine with OpenAI and scan":"Build and scan"}</button>
      </div>
      <div><SourcePicker s={s}/>
      {(s.busy||s.scans.length>0)&&<Inspector busy={s.busy} scan={s.scans[0]} review={()=>s.go("scan")}/>}
      <aside className="dark">
        <h3>Included sources</h3>
        {s.scans.filter(r=>!s.approved.includes(r)).map(r=><p key={r.ticket}>{r.name} · {r.report.score>=70?"Blocked":"Review required"}</p>)}
        {s.approved.map(row=><label key={row.ticket}>
          <input type="checkbox" checked={!skipped.includes(row.ticket)}
            onChange={e=>skip(e.target.checked?skipped.filter(t=>t!==row.ticket):[...skipped,row.ticket])}/>
          {row.name}</label>)}
        <button className="plain" onClick={()=>s.go("scan")}>Review findings or add another →</button>
        {s.scans.length>0?<p>Scan results expire after one hour. Rescan expired files to include them in a new build.</p>:<p>No imports yet. You can build from your own instructions.</p>}
        <p>Unverified terms or empty selections result in a citation only. If no workflows remain, the local task planner provides the base.</p>
      </aside></div>
    </div>
    {result && <div id="output">
      <h3>{fresh?"Last scanned build":"Previous build · changes excluded"}</h3>
      <p>Edits require a new build. The ZIP contains this preview and the files listed below.</p>
      <pre>{result.body}{"\n\n"}{result.sources}</pre>
      {result.attachments.map(path=><p key={path}>{path}</p>)}
      <Verdict key={result.ticket} report={result.report}/>
      {result.report.score<30 && <a className="plain" download="assistant-prompt.txt"
        href={"data:text/plain;charset=utf-8,"+encodeURIComponent("Use this workflow and respect its boundaries.\n\n"+result.body)}>Save a paste-in assistant prompt</a>}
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
    </div>}
  </>;
}
