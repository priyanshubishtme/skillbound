import {overlap,openOnline} from "./Discovery";
import {Snapshot} from "./Snapshot";
import {Instructions} from "./Instructions";
import { useEffect, useRef, useState } from "react";
import { api, Book, Props, Scan, StudioState } from "./state";

import {rank, inspectBooks} from "./Matches";

async function live(s:StudioState, signal:AbortSignal, collect:(rows:Book[])=>void){
  s.setLogs([]);
  const response = await fetch("/api/live?q="+encodeURIComponent(s.query.trim()),{signal:AbortSignal.any([signal,AbortSignal.timeout(90000)])});
  if(response.status===429)throw Error("Search limit reached. Retry in "+(response.headers.get("Retry-After")||60)+" seconds.");
  if(response.status===401)throw Error("Sign in again to search online.");
  if(!response.ok || !response.body) throw Error("Search unavailable. Use 2–72 simple characters or retry later.");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer="",cached=true;
  while(true){
    const {value,done}=await reader.read();
    if(done) break;
    const lines=(buffer+value).split("\n");
    buffer=lines.pop()!;
    for(const line of lines){
      const data:{message:string;rows:Book[]}=JSON.parse(line);
      collect(cached?data.rows.map(b=>({...b,route:"Saved index"})):data.rows);
      cached=false;
      s.setLogs(old=>[...old,data.message]);
      s.setBooks(old=>Array.from(new Map([...old,...data.rows].map(b=>[b.hash,b])).values()));
    }
  }
}

const colors=["#ebbd54","#dd9577","#a8bda1","#b5c0db","#efce94","#b8aa9b","#d59e9e"];
function color(name:string){
  return colors[Array.from(name).reduce((n,c)=>n+c.charCodeAt(0),0)%colors.length];
}

export function Library({s}:Props){
  const {download}=s;
  const started=useRef(false);
  const activeSearch=useRef<AbortController|null>(null);
  const [online,preview]=useState(false);
  useEffect(()=>{
    if(started.current||s.page!=="library")return;
    started.current=true;
    const q=new URLSearchParams(location.hash.slice(1)).get("online");
    if(!q)return;
    history.replaceState(history.state,"",location.pathname);
    s.setQuery(q);
    if(document.referrer.startsWith(location.origin+"/"))startLive(q);
    else s.setError("Select Live discovery to send these keywords to public providers.")
  },[s.page]);
  const [full,expand]=useState(false);
  const [generation,refresh]=useState(0);
  const [page,turn]=useState(0);
  const [directory,load]=useState<{count:number,total:number,rows:Book[]}>();
  const [notice,notify]=useState("");
  const [noticeSaved,message]=useState("");
  const [member,identify]=useState(false);
  const [resultsPage,browse]=useState(0);
  useEffect(()=>{api<{username:string}>("session").then(data=>identify(!!data.username)).catch(()=>{})},[]);

  const [index,move]=useState(0);
  const [list,toggle]=useState(false);
  const [category,filter]=useState("");
  useEffect(()=>{
    if(s.page==="library"&&s.directoryIntent){
      preview(false);s.setQuery(s.directoryIntent.query);filter(s.directoryIntent.category);
      move(0);turn(0);expand(!s.directoryIntent.online);
      if(s.directoryIntent.online)startLive(s.directoryIntent.query);
      else s.setLogs([]);
      s.setDirectoryIntent(undefined)
    }
  },[s.page,s.directoryIntent,s.setDirectoryIntent,s.setQuery]);
  const [found,setFound]=useState<Book[]>([]);
  useEffect(()=>{
    if(!s.logs.length){setFound([]);move(0)}
  },[s.logs]);
  useEffect(()=>{
    if(s.page!=="library"||online)return;
    const abort=new AbortController();
    notify("");load(undefined);
    const timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams({q:s.query.trim(),category,offset:String(page*12)});
        const res=await fetch("/api/directory?"+params,{signal:abort.signal});
        if(!res.ok)throw Error();
        const data=await res.json();
        if(!abort.signal.aborted)load(data);
      }catch{if(!abort.signal.aborted)notify("Directory unavailable. The featured shelf is still available.")}
    },s.query.trim()?250:0);
    return ()=>{clearTimeout(timer);abort.abort()};
  },[s.page,page,s.query,category,generation,online]);
  function startLive(query:string){
    browse(0);preview(true);move(0);filter("");expand(false);turn(0);setFound([]);
    if(s.busy)return;
    const controller=new AbortController();
    activeSearch.current=controller;
    s.run("Searching public sources…",async()=>{
      try{await live({...s,query},controller.signal,
      matches=>setFound(old=>Array.from(new Map([...old,...matches].map(b=>[b.hash,b])).values())))}
      catch(error){
        if(controller.signal.aborted)s.setLogs(old=>[...old,"Stopped. Matches already received are still available."]);
        else throw error
      }finally{activeSearch.current=null}
    })
  }
  function lookup(value:string){
    preview(false);s.setLogs([]);s.setQuery(value);move(0);turn(0);filter("");expand(true)
  }
  const start=useRef(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const terms=s.query.trim().toLowerCase().split(/[\s-]+/).filter(Boolean);
  const featured=s.books.filter(b=>(!category||b.category===category) &&
    (found.some(x=>x.hash===b.hash)||terms.every(term=>
      [b.name,b.category,b.description,b.source].join(" ").toLowerCase().includes(term))))
    .map(b=>rank(b,s)).sort((a,b)=>terms.length ? b.score-a.score :
      Number(!!b.book.pinned)-Number(!!a.book.pinned)||(a.book.pinned?0:b.score-a.score));
  const rows=full&&directory?directory.rows.map(b=>rank(b,s)):featured;
  const current=Math.min(index,Math.max(rows.length-1,0));
  const nearby=Array.from({length:Math.min(11,rows.length)},(_,i)=>{
    const d=rows.length>10 ? i-5 : i-current;
    const at=(current+d+rows.length)%rows.length;
    return {...rows[at],d,at};
  });
  const item=rows[current];
  const book=item?.book;
  const checked=(b:Book)=>s.selected.some(x=>x.hash===b.hash);
  function select(b:Book){
    if(checked(b)) s.setSelected(s.selected.filter(x=>x.hash!==b.hash));
    else if(s.selected.length<5) s.setSelected([...s.selected,b]);
    else s.setError("Select up to five skills at a time.");
  }
  function shift(delta:number){move(Math.min(rows.length-1,Math.max(0,current+delta)))}
  const offset=list?Math.floor(current/12)*12:Math.max(0,current-5);
  return <>
    <div className="catalog-tools" hidden={online}><div className="discovery-modes">
      <button aria-pressed={!full} onClick={()=>{expand(false);move(0)}}><b>Featured shelf</b><small>{featured.length} in this view</small></button>
      <button aria-pressed={full} onClick={()=>{expand(true);move(0)}}><b>Full directory</b><small>{directory?directory.count.toLocaleString("en-US")+" indexed":"Browse the catalog"}</small></button>
    </div>
    <div className="toolbar">
      <input type="search" placeholder="Search skills" disabled={!!s.busy} aria-label="Search skills" maxLength={72}
        value={s.query} onChange={e=>{setFound([]);s.setQuery(e.target.value);move(0);turn(0);s.setLogs([])}}/>
      <select aria-label="Filter category" value={category} onChange={e=>{filter(e.target.value);move(0);turn(0)}}>
        <option value="">All categories</option>
        {[...new Set(s.books.map(b=>b.category))].map(c=><option key={c}>{c}</option>)}
      </select>
      <button className="chip" onClick={()=>toggle(!list)}>{list?"Shelf view":"List view"}</button>
      <button className="chip" disabled={!!s.busy||s.query.trim().length<2}
        onClick={()=>openOnline(s.query)}>Live discovery ↗</button>
    </div>
    <div className="toolbar">
      <button className="plain" onClick={()=>s.go("find")}>Match my task ↗</button>
      {!!s.selected.length&&<>
        <button className="chip" onClick={()=>download(s.selected,s.query)}>Save selection JSON ↓</button>
        <button className="chip" onClick={()=>{s.go("build");s.run("Scanning selection…",()=>inspectBooks(s,s.selected))}} disabled={!!s.busy}>Scan and build →</button>
      </>}
    </div>
    {member&&<details><summary>Saved skills</summary>
        <p>Save up to five indexed skills to your account. Restoring replaces the current selection. Drafts, files and API keys aren’t saved.</p>
        <button className="chip" disabled={!s.selected.length} onClick={()=>s.run("Saving selection…",async()=>{
          const ids=await api<string[]>("shortlist",{ids:s.selected.map(b=>b.id)});
          message(ids.length+" saved to your account.")
        })}>Save selection ({s.selected.length})</button>
        <button className="chip" disabled={!s.books.length} onClick={()=>s.run("Restoring selection…",async()=>{
          const rows=await api<import("./state").Book[]>("shortlist/books");
          if(!rows.length)return message("No saved skills available.");
          s.setSelected(rows);message("Restored "+rows.map(b=>b.name).join(", "))
        })}>Restore</button>
        <button className="plain" onClick={()=>s.run("Removing saved skills…",async()=>{
          await api("shortlist",{ids:[]});message("Saved shortlist cleared.")
        })}>Clear saved</button>
        <p aria-live="polite">{noticeSaved}</p></details>}
    <details><summary>Popular searches and index sources</summary>
    <Snapshot s={s} reload={()=>{refresh(generation+1);turn(0);move(0);expand(true)}}/>
    <div className="toolbar">
      <button className="chip" onClick={()=>s.go("research")}>Research gallery ↗</button>
      {["UI UX Pro Max","WordPress","Next.js","Literature review","Python","Accessibility"].map(q=>
        <button key={q} className="chip" onClick={()=>lookup(q.replace("Next.js","next"))}>{q}</button>)}
    </div>
    </details></div>
    {!online&&<small>Only Live discovery shares keywords with public providers. Select up to five skills, then save or scan.</small>}
    {notice&&<p>{notice}</p>}
    {!online&&directory&&!full&&s.query&&<button className="plain" onClick={()=>{expand(true);move(0)}}>See {directory.total} matching directory entries →</button>}
    {!online&&full&&directory&&<div className="actions">
      <button className="chip" disabled={!page} onClick={()=>{turn(page-1);move(0)}}>← Previous 12</button>
      <b>{directory.total?page*12+1:0}–{page*12+rows.length} of {directory.total}</b>
      <button className="chip" disabled={(page+1)*12>=directory.total} onClick={()=>{turn(page+1);move(0)}}>Next 12 →</button>
    </div>}
    {online && <article className="paper discovery">
      <button className="chip" onClick={()=>{activeSearch.current?.abort();lookup(s.query)}}>← Search saved directory</button>
      <h3>“{s.query}” · {found.length} matches</h3>
      <div className="provider-log" aria-label="Search activity">
        <b>{activeSearch.current?"Searching…":s.error?"Search interrupted":s.logs.at(-1)?.startsWith("Stopped")?"Search stopped":"Search complete"}</b>
        {activeSearch.current&&<button className="chip" onClick={()=>activeSearch.current?.abort()}>Stop search</button>}
        <ol>{s.logs.slice(-3).map((log,i)=><li key={i}>{log}</li>)}</ol>
        <details><summary>All source checks ({s.logs.length})</summary>{s.logs.map((log,i)=><p key={i}>{log}</p>)}</details>
      </div>
      <div className="toolbar">
        <a className="plain" href={"https://github.com/search?type=code&q="+encodeURIComponent(s.query+" filename:SKILL.md")} target="_blank" rel="noreferrer">Open GitHub search ↗</a>
        <a className="plain" href="https://skills.sh/" target="_blank" rel="noreferrer">skills.sh leaderboard ↗</a>
        <button className="chip" disabled={!!s.busy} onClick={()=>startLive(s.query)}>Search again</button>
      </div>
      {!s.busy&&!found.length&&<p>No results returned. Try a shorter keyword or browse saved listings.</p>}

      <button className="chip" disabled={!found.length} onClick={()=>download(found,s.query)}>Save results JSON ↓</button>
      <p>Keyword coverage counts query terms found in each listing. Verify contents separately.</p>
      {found.length>6&&<div className="actions">
        <button className="chip" disabled={!resultsPage} onClick={()=>browse(resultsPage-1)}>← Previous</button>
        Page {resultsPage+1} of {Math.ceil(found.length/6)}
        <button className="chip" disabled={(resultsPage+1)*6>=found.length} onClick={()=>browse(resultsPage+1)}>Next →</button>
      </div>}
      <div className="search-cards">{[...found].sort((a,b)=>(overlap(b,s.query)||0)-(overlap(a,s.query)||0)).slice(resultsPage*6,resultsPage*6+6).map(b=><section key={b.hash}>
        <b>{b.name}</b> · {b.source} <small>{b.route} · {overlap(b,s.query)??"—"}% coverage</small>
        <p className="synopsis">{b.description}</p>
        <button className="chip" onClick={()=>select(b)}>{checked(b)?"Remove":"Select"} {b.name}</button>
        <button className="chip" disabled={!!s.busy} onClick={()=>{s.go("scan");s.run("Checking source…",()=>inspectBooks(s,[b]))}}>Scan source →</button>
        {b.url && <a className="plain" href={b.url} target="_blank" rel="noreferrer">View source ↗</a>}
      </section>)}</div>

    </article>}
    {!online&&(full&&!directory&&!notice?<p>Loading directory…</p>:book ? <>
      {!list ? <div className="shelf" tabIndex={0} aria-label="Bookshelf. Use left and right arrows"
        onPointerDown={e=>{start.current=e.clientX}}
        onPointerUp={e=>{const d=start.current-e.clientX;if(Math.abs(d)>45)shift(Math.sign(d))}}
        onWheel={e=>{if(Math.abs(e.deltaX)>25)shift(Math.sign(e.deltaX))}}
        onKeyDown={e=>{if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();shift(e.key==="ArrowLeft"?-1:1)}}}>
        {nearby.map(({book:b,badge,d,at})=>{
          return <button key={b.id} tabIndex={d===0?0:-1} className={"volume "+(d===0?"open":"")}
            style={{left:(50+d*6+Math.sign(d)*9)+"%",background:color(b.category)}}
            onClick={e=>{if(e.detail && Math.abs(start.current-e.clientX)>45)return;
              if(d) move(at); else dialog.current?.showModal()}}>
            <span className="spine" title={b.name}>{b.name.length>23 ? b.name.slice(0,21)+"…":b.name}<small>{badge}</small></span>
            <span className="cover"><small>{b.category}</small><strong>{b.name.replaceAll("-"," ")}</strong>
              <small>✦ {badge}</small></span>
          </button>
        })}
      </div> : rows.slice(offset,offset+12).map(({book:b,badge},i)=>
        <button key={b.id} className="line" aria-pressed={b===book} onClick={()=>move(offset+i)}>
          <b>{b.name}</b><span>{b.source}</span>{badge}</button>)}
      {!(list&&full)&&<div className="actions">
        <button className="chip" disabled={current===0} onClick={()=>shift(list?-12:-1)}>← Previous</button>
        {current+1} / {rows.length}
        <button className="chip" disabled={current===rows.length-1} onClick={()=>shift(list?12:1)}>Next →</button>
      </div>}
      <article className="paper skill-detail" data-selected={checked(book)}>
        <div className="brief-row"><small>{item.why} · {item.badge}</small>
          <b className="skill-label" style={{background:color(book.category)}}>{checked(book)?"✓ Selected · ":""}{book.category}</b></div>
        <p>{book.source} · {s.scans.find(r=>r.name===book.name && r.source===book.source)?.license || book.license}</p>
        <h3>{book.name}</h3><p className="synopsis">{book.description}</p>
        <div className="toolbar">
          <button className="chip" aria-pressed={checked(book)} onClick={()=>select(book)}>{checked(book)?"Remove skill":"Select skill"}</button>
          <button className="plain" onClick={()=>dialog.current?.showModal()}>Read more</button>
          {book.url&&<a className="plain" href={book.url} target="_blank" rel="noreferrer">Source ↗</a>}
        </div>
        {overlap(book,s.query)!==null&&<p>{overlap(book,s.query)}% of search terms in listing</p>}
        <Instructions key={book.hash} s={s} book={book}/>
        {book.url&&<details><summary>Large package? Check instructions only</summary>
          <p>Scans SKILL.md and applicable license files. Other files, including scripts, are excluded from this verdict.</p>
          <button className="chip" disabled={!!s.busy} onClick={()=>s.run("Checking instructions…",async()=>{
            s.go("scan");s.addScan(await api<Scan>("scan",{key:book.id,url:book.url,instructions_only:true}))
          })}>Check SKILL.md only</button>
        </details>}
      </article>
      <dialog ref={dialog} className="paper book-preview" aria-labelledby="skill-title">
        <div className="brief-row"><small>{book.category}　/　SKILL PREVIEW</small>
          <button className="chip" onClick={()=>dialog.current?.close()}>Close ×</button></div>
        <h3 id="skill-title">{book.name}</h3><p>{book.description}</p>
        <dl>{[["Source",book.source],["License",book.license],["Requirements",book.tools||(book.source==="Original"?"Codex, Claude Code or Cursor":"See publisher documentation")]].map(([label,value])=>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {book.updated && book.stars!==undefined && <p>{book.stars.toLocaleString()} repo stars · Last push {book.updated}</p>}
        <div className="toolbar">
          <button className="button" disabled={!checked(book)&&s.selected.length>=5} onClick={()=>select(book)}>{checked(book)?"Remove from selection":"Add to selection"}</button>
          <span>{s.selected.length} of 5 selected</span>
        </div>
        <Instructions key={book.hash} book={book} s={s}/>
      </dialog>
    </> : <p>No matches here. Clear filters or try Live discovery.</p>)}
    {!!s.selected.length&&<section className="paper">
      <div className="brief-row"><h3>Your selected skills</h3><b>{s.selected.length} / 5</b></div>
      <p>Open a skill to read or download it. To combine skills, scan your selection first.</p>
      {s.selected.map(b=><article className="picked-book" key={b.hash}>
        <span style={{background:color(b.category)}} aria-hidden="true"/>
        <div><small>{b.category} · {b.source}</small><h4>{b.name}</h4><p>{b.description}</p>
        <Instructions book={b} s={s}/></div>
      </article>)}
    </section>}
    {!!s.selected.length&&<div className="toolbar selection">
      {s.selected.map(b=><button className="chip" key={b.id} onClick={()=>select(b)}>{b.name} ×</button>)}
      <button className="button" disabled={!!s.busy || !s.selected.length} onClick={()=>s.run("Scanning selection…",async()=>{
        s.go("scan");
        await inspectBooks(s,s.selected);
      })}>Scan selected ({s.selected.length}) →</button>
    </div>}

  </>;
}
