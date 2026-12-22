import {Drop} from "./Drop";
import {Instructions} from "./Instructions";
import {useEffect,useMemo,useState} from "react";
import {Book, Props, StudioState, Scan, api, risk} from "./state";

const related:Record<string,string[]>={
  "Web design":["UI","UX"],UI:["Web design","UX"],UX:["UI","Web design"],
  Coding:["Data"],Writing:["Research","Marketing"],Research:["Data","Writing"],
  Marketing:["Writing"],Data:["Research"],"Problem solving":["Research"]
};
const generic=new Set("this that with from into your make should create help want include have will work sure examples using".split(" "));

function keywords(a:StudioState["answers"]){
  return [...new Set([a.task,a.focus,a.output,a.checks,a.tools,a.agent].join(" ")
    .toLowerCase().match(/[a-z0-9]{3,}/g))].filter(w=>!generic.has(w));
}

export function rank(book:Book,s:Pick<StudioState,"answers"|"scans">,words=keywords(s.answers)){
  const a=s.answers;
  const title=book.name.toLowerCase().split(/\W+/);
  const text=(book.name+" "+book.description).toLowerCase();
  const terms=words.filter(w=>text.includes(w));
  const category=book.category===a.goal;
  const near=related[a.goal]?.includes(book.category);
  const scan=s.scans.find(r=>r.name===book.name&&r.source===book.source);
  const score=(category?32:near?12:0)+terms.reduce((n,t)=>n+(title.includes(t)?14:6),0)
    +(book.source==="Original"?5:0)-(book.id.startsWith("directory-")?3:0)
    +(scan?8-scan.report.score:0);
  const why=[category?book.category+" match":near?"Related · "+book.category:"",...terms.slice(0,4),
    book.source==="Original"&&"Reusable workflow"].filter(Boolean).join(" · ")||book.route;
  const possible=(a.goal?32:0)+14*words.length;
  const fit=possible?Math.round(100*((category?32:near?12:0)+terms.reduce((n,t)=>n+(title.includes(t)?14:6),0))/possible):0;
  return {book,fit,score,why,matched:category||near||terms.length>0,badge:scan?risk(scan.report.score)+" risk":"Unscanned"};
}

export async function inspectBooks(s:StudioState,books:Book[]){
  const failures:string[]=[];
  for(const b of books){
    try{
      const row=await api<Scan>("scan",{key:b.id,url:b.url||""});
      s.addScan(row);
      if(row.report.score>=30)failures.push(b.name+": "+risk(row.report.score)+" risk. Review the scan.");
    }catch(e){failures.push(b.name+": "+(e instanceof Error?e.message:"Unavailable"))}
  }
  if(failures.length)throw Error(failures.join(" · "));
}

export function Matches({s,edit}:{s:StudioState;edit:()=>void}){
  const [count,more]=useState(6);
  const [mode,filter]=useState("Recommended");
  const [index,setIndex]=useState<Book[]>();
  const [failed,fail]=useState(false);
  const {books,answers,scans}=s;
  useEffect(()=>{
    let active=true;
    api<Book[]>("match-index").then(rows=>{if(active)setIndex(rows)})
      .catch(()=>{if(active)fail(true)});
    return ()=>{active=false};
  },[]);
  const candidates=useMemo(()=>{
    if(!index)return books;
    const ids=new Set(index.map(row=>row.id));
    return index.concat(books.filter(b=>b.id.startsWith("remote-")&&!ids.has(b.id)));
  },[index,books]);
  const matched=useMemo(()=>{
    const words=keywords(answers);
    return candidates.map(b=>rank(b,{answers,scans},words)).filter(r=>r.matched&&r.score>0);
  },[answers,scans,candidates]);
  const rows=matched.filter(r=>mode==="Originals"?r.book.source==="Original":mode==="Exact category"?r.book.category===s.answers.goal:true)
    .sort((a,b)=>mode==="Highest fit"?b.fit-a.fit:b.score-a.score);
  const a=s.answers;
  return <section className="match-results">
    <small>YOUR SHORTLIST　·　{a.agent||"Any agent"}</small>
    <p role="status">{failed?"Directory unavailable. Showing shelf matches only.":index?
      "Checked "+index.length.toLocaleString("en-US")+" indexed skills.":"Checking the full directory…"}</p>
    <h2>{rows.length?rows.length+" matching skills":s.books.length?"Explore available skills":"Loading skills…"}</h2>
    <p>{[a.goal,a.focus,a.output,a.style].filter(Boolean).join(" · ")}</p>
    <p>{a.task}</p>
    <div className="toolbar">
      <button className="chip" onClick={edit}>Edit answers</button>
      <button className="chip" onClick={()=>{s.setLogs([]);s.setDirectoryIntent({category:"",query:""});s.go("library")}}>Full directory →</button>
      <button className="plain" onClick={()=>{s.setLogs([]);s.setQuery(a.focus||a.goal);s.go("library")}}>Choose online search terms ↗</button>
    </div>
    <div className="toolbar">{["Recommended","Highest fit","Originals","Exact category"].map(m=>
      <button className="chip" key={m} aria-pressed={mode===m} onClick={()=>{filter(m);more(6)}}>{m}</button>)}</div>
    <details><summary>How is fit measured?</summary>
      <p>Fit measures overlap with your preferences. Category earns 32 points or 12 for a related category. Each keyword earns 14 for a title word or 6 for a text match. The percentage uses the maximum possible points. It can’t predict accuracy or safety.</p>
      <p>Recommended also rewards originals and recent scans and subtracts risk. Directory listings are unverified. Inspect them before use.</p>
    </details>
    <button className="plain" onClick={()=>{s.setDirectoryIntent({category:"",query:(a.focus||a.goal).slice(0,72)});s.go("library")}}>Search full directory →</button>
    {!rows.length&&mode!=="Recommended"&&<p>No matches in this filter. Try Recommended.</p>}
    <div className="match-grid">
      {(rows.length||mode!=="Recommended"?rows:s.books.map(b=>rank(b,s))).slice(0,count).map(({book:b,why,badge,fit},i)=>{
        const picked=s.selected.some(x=>x.hash===b.hash);
        return <section key={b.id} className="match-card" style={{animationDelay:i*35+"ms"}}>
          <small>{i===0&&rows.length?"TOP MATCH":b.category} · {badge}</small>
          <h3>{b.name}</h3><p>{b.description}</p>
          <label>{fit}% preference fit<progress max={100} value={fit}/></label>
          <small>{why}</small><p>{b.source}</p>
          <div className="toolbar">
            <button className="chip" aria-pressed={picked} disabled={!picked&&s.selected.length>=5}
              onClick={()=>s.setSelected(picked?s.selected.filter(x=>x.hash!==b.hash):[...s.selected,b])}>
              {picked?"✓ Selected":"Select skill"}</button>
            {b.url&&<a href={b.url} target="_blank" rel="noreferrer">Source ↗</a>}
          </div>
          <Instructions book={b} s={s}/>
        </section>
      })}
    </div>
    {count<rows.length&&<button className="plain" onClick={()=>more(count+6)}>More matches ↓</button>}
    <div className="selection toolbar">
      <button className="button" disabled={!!s.busy||!s.selected.length} onClick={()=>{
        s.go("scan");s.run("Scanning selection…",()=>inspectBooks(s,s.selected))
      }}>Scan selected ({s.selected.length}) →</button>
      <button className="chip" onClick={()=>s.go("build")}>Open builder →</button>
    </div>
  </section>;
}

export function SourcePicker({s}:Props){
  const [text,search]=useState("");
  const [url,link]=useState("");
  const rows=s.books.map(b=>rank(b,s)).filter(({book:b})=>text.toLowerCase().trim().split(/\s+/)
    .every(t=>(b.name+" "+b.category+" "+b.description).toLowerCase().includes(t)))
    .sort((a,b)=>b.score-a.score).slice(0,5);
  function upload(file:File){
    if(file.size>512000)return s.setError("Upload exceeds 512 KB.");
    s.run("Scanning upload…",async()=>{
      const form=new FormData();form.append("file",file);
      s.addScan(await api<Scan>("upload",form))
    });
  }
  return <section className="paper picker">
    <h3>Add source instructions</h3>
    <p>Optional. Pick a workflow to scan and blend into your draft.</p>
    {s.selected.length>0&&<button className="chip" disabled={!!s.busy} onClick={()=>
      s.run("Checking your shortlist…",()=>inspectBooks(s,s.selected))}>Scan shortlist ({s.selected.length})</button>}
    <label>Search {s.books.length} skills<input type="search" placeholder="Try accessibility" value={text} onChange={e=>search(e.target.value)}/></label>
    {rows.map(({book:b})=><button key={b.id} className="source-option" disabled={!!s.busy}
      onClick={()=>s.run("Checking "+b.name+"…",()=>inspectBooks(s,[b]))}>
      <span><b>{b.name}</b><small>{b.source}</small></span><b>+ Scan</b></button>)}
    {!rows.length&&<p>Try fewer words or paste a GitHub folder.</p>}
    <label>GitHub skill folder<input value={url} onChange={e=>link(e.target.value)}/></label>
    <button className="chip" disabled={!!s.busy||!url.trim()} onClick={()=>s.run("Scanning link…",async()=>{
      s.addScan(await api<Scan>("scan",{url}));link("")
    })}>Scan and add</button>
    <Drop disabled={!!s.busy} receive={upload}>
    <label>Upload Markdown or ZIP<input type="file" accept=".md,.markdown,.zip" disabled={!!s.busy}
      onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)upload(file)}}/></label>
    <p>Drop a SKILL.md or ZIP here. We scan it first and check which instructions can be reused.</p></Drop>
  </section>;
}
