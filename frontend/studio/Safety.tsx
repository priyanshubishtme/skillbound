import {Inspector} from "./Inspector";
import {Drop} from "./Drop";
import {ScanActivity} from "./ScanActivity";
import { useState } from "react";
import { api, Props, Report, risk, Scan } from "./state";

export function Verdict({report:r}:{report:Report}){
  const [severity,filter]=useState("");
  const base=r.count?({info:0,low:10,medium:30,high:70,critical:95}[r.findings[0].level]??70):0;
  const extra=Math.min(20,Math.max(0,r.count-1)*5);
  const levels=[...new Set(r.findings.map(f=>f.level))];
  const [review,write]=useState("");
  return <article className="paper">
    <div className="gauge">
      <svg viewBox="0 0 120 65" aria-hidden="true">
        <path d="M6 58a54 54 0 0 1 108 0" />
        <path d="M6 58a54 54 0 0 1 108 0" pathLength="100" strokeDasharray={r.score+" 100"}/>
      </svg>
      <strong>{r.score}</strong>
    </div>
    <h3>Risk score · {risk(r.score)}</h3>
    <div className="breakdown"><b>{base} base</b> + <b>{extra} extra</b> → <b>{r.score} / 100</b></div>
    <p>{r.count?"Strongest finding · "+r.findings[0].level:"No findings detected"} · capped at 100</p>
    <p>{new Date(r.scanned).toLocaleString()} · {r.files} files · {r.count} findings</p>
    <p>{r.score>=70?"High risk. Blocked from building and export.":"A low score cannot guarantee safety."}</p>
    <p>{r.coverage} {r.caveat}</p>
    <details><summary>Files inspected ({r.files})</summary>
      {r.inventory.map(file=><p key={file}>{file}</p>)}
    </details>
    {!!levels.length && <div className="toolbar">{["",...levels].map(level=>
      <button className="chip" key={level} aria-pressed={level===severity} onClick={()=>filter(level)}>
        {level||"All"} · {r.findings.filter(f=>!level||level===f.level).length}
      </button>)}</div>}
    {r.count>r.findings.length && <p>Showing the 60 highest-priority findings.</p>}
    {r.findings.filter(f=>!severity||severity===f.level).map((f,i)=><p key={i}><b>{f.level} · {f.file}:{f.line||"?"}</b> {f.reason}</p>)}
    <details><summary>How scoring works</summary>
      <p>Higher means riskier. The strongest finding sets the base. Info 0, low 10, medium 30, high 70, critical 95.
        Each extra finding adds 5 up to 20 extra, capped at 100.
        Low 0–29, medium 30–69, high 70–100. Static checks only.</p>
    </details>
    {!!r.count && <details><summary>Flag a possible false positive</summary>
      <textarea value={review} placeholder="Explain why the finding may be incorrect. Omit private details."
        onChange={e=>write(e.target.value)}/>
      <a className="plain" download="review-request.txt"
        href={"data:text/plain;charset=utf-8,"+encodeURIComponent(r.hash+"\n"+r.scanned+"\n"+review)}>Save review request</a>
      <p>Share this file with a reviewer. It cannot override the block.</p>
    </details>}
  </article>;
}

export function Safety({s}:Props){
  const [choices,list]=useState<{name:string;url:string}[]>([]);
  const [url,change]=useState("");
  const [note,setNote]=useState("");
  const first=s.scans[0];
  function upload(file:File){
    if(!/\.(md|markdown|zip)$/i.test(file.name))return s.setError("Drop Markdown or a ZIP.");
        s.run("Inspecting "+file.name+"…",async()=>{
          if(file.size>512000) throw Error("Upload exceeds 512 KB.");
          const data=new FormData();data.append("file",file);
          s.addScan(await api<Scan>("upload",data));setNote("");
        });
  }
  async function scan(link:string){
    list([]);setNote("");
    s.addScan(await api<Scan>("scan",{url:link}));
  }
  return <div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div className="brief-row">
      <h2>Inspect a skill</h2>
      <button className="chip" onClick={()=>s.go("reports")}>Global phishing reports ↗</button>
    </div>
    <Inspector scan={first} busy={s.busy}/>
    <div className="source-grid"><div className="paper"><h3>Public GitHub</h3><p>Paste a repository, folder or file link.</p>
      <input aria-label="Public GitHub folder" placeholder="https://github.com/owner/repo/tree/main/skill" value={url} onChange={e=>{list([]);change(e.target.value)}}/>
      <button className="button" disabled={!url.trim()||!!s.busy} onClick={()=>s.run("Inspecting repository…",async()=>{
        const options=await api<typeof choices>("locate",{url});
        if(options.length)list(options);else await scan(url);
      })}>Scan link</button>
    </div>
    <Drop receive={upload} disabled={!!s.busy}><h3>Drop Markdown or ZIP</h3>
      <p>UTF-8 · 128 KB per file · 40 files · 512 KB total</p>
      <input type="file" aria-label="Upload skill" accept=".zip,.md,.markdown" disabled={!!s.busy} onChange={e=>{
        const file=e.target.files?.[0]; if(!file)return;
        e.target.value="";
        upload(file);
      }}/>
    </Drop></div>
    {choices.length>0 && <article className="paper"><h3>Choose a folder to scan</h3>
      <div className="passages">{choices.map(c=><button key={c.url} className="line" disabled={!!s.busy}
        onClick={()=>s.run("Scanning "+c.name+"…",()=>scan(c.url))}>{c.name} ↗</button>)}</div>
    </article>}
    <details>
      <summary>Choose a local skill folder</summary>
      <p>Choose just the skill folder. All files in that folder will be sent to the Skillbound server for scanning.</p>
      <input aria-label="Skill folder" type="file" multiple {...{webkitdirectory:""}} disabled={!!s.busy}
        onChange={e=>{
          const files=Array.from(e.target.files || []);
          e.target.value="";
          if(!files.length)return;
          s.run("Checking the folder…",async()=>{
            if(files.length>40 || files.reduce((total,f)=>total+f.size,0)>512000)
              throw Error("Choose up to 40 text files and 512 KB in total.");
            const data=new FormData();
            for(const file of files) data.append("files",file,file.webkitRelativePath.split("/").slice(1).join("/"));
            s.addScan(await api<Scan>("folder",data));setNote("");
          });
        }}/>
    </details>
    {first && <div className="draft-note" role="status">
      <b>Scan complete · {risk(first.report.score)} risk · {first.report.count} findings</b>
      <p>{first.importNote}</p>
      {!!first.omitted&&<p>Instructions only · {first.omitted} other files excluded. This score does not cover the full package.</p>}
      <div className="toolbar">
        {s.approved.includes(first)&&<button className="button" onClick={()=>s.go("build")}>Open builder with approved sources →</button>}
        <button className="chip" onClick={()=>document.getElementById("report")?.scrollIntoView()}>Review findings ↓</button>
      </div>
    </div>}
    <section className="network" style={{order:first?2:0}}>
      <div className="activity-panel"><ScanActivity scans={s.scans}/>
        <p>Compare phishing reports for 249 countries and territories. These figures are separate from your file’s risk score.</p>
        <button className="plain" onClick={()=>s.go("reports")}>Explore the world map →</button>
      </div>
      <aside className="dark">
        <small>STATIC ANALYSIS</small>
        <h3>{first ? first.name : "No scan yet"}</h3>
        <p>{first ? first.report.files+" files inspected · "+first.report.count+" findings" : "Scan a source to review risk, license and referenced hosts."}</p>
        {first && <p>{first.license} · {first.parts.length} eligible passages</p>}
        <div className="hosts">{first?.report.hosts.map(host=><div key={host}>{host}</div>)}</div>
        <p>URLs in files do not prove network activity. No locations are inferred.</p>
      </aside>
    </section>
    {first ? <div className="split reverse">
      <div>
        <h3 id="report">Inspection report</h3>
        <Verdict key={first.ticket} report={first.report}/>
        {s.key && <button className="plain" onClick={()=>s.run("Explaining findings…",async()=>{
          setNote((await api<{text:string}>("model",{ticket:"",mode:"explain",text:JSON.stringify(first.report.findings).slice(0,4800)},s.key)).text);
        })}>Send findings for AI explanation</button>}
        {note && <p>{note}</p>}
      </div>
      <aside className="dark">
        <h3>Scan history</h3>
        <p>Remove any sources you don’t want in the build.</p>
        {s.scans.map(row=><div key={row.ticket}>
          <button className="line" onClick={()=>{setNote("");s.setScans([row,...s.scans.filter(x=>x!==row)])}}>
            {row.name} · {risk(row.report.score)} ({row.report.score})</button>
          {row.report.score>=30 && row.report.score<70 && <label>
            <input type="checkbox" checked={s.accepted.includes(row.ticket)}
              onChange={e=>s.setAccepted(e.target.checked?[...s.accepted,row.ticket]:s.accepted.filter(t=>t!==row.ticket))}/>
            I accept this risk</label>}
          <button className="plain" onClick={()=>{setNote("");s.setScans(s.scans.filter(x=>x!==row))}}>Remove</button>
        </div>)}
        <button className="button" disabled={!s.approved.length||!!s.busy} onClick={()=>s.go("build")}>Build with {s.approved.length} →</button>
      </aside>
    </div> : <button className="plain" onClick={()=>s.go("library")}>Choose from the library →</button>}
  </div>;
}
