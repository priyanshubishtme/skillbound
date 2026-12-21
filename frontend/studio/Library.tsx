import { useRef, useState } from "react";
import { Book, Props, StudioState, Scan, api, risk } from "./state";

function rank(book:Book,s:StudioState){
  const words = new Set([s.answers.task,s.answers.focus,s.answers.output,s.answers.checks].join(" ").toLowerCase().split(/\W+/).filter(x=>x.length>3));
  const text = (book.name+" "+book.description).toLowerCase();
  const terms = [...words].filter(w=>text.includes(w));
  const category = book.category===s.answers.goal;
  const scan = s.scans.find(r=>r.name===book.name && r.source===book.source && (!book.url||book.id.startsWith("directory-")||book.url===r.url));
  const score = (category?40:0)+terms.length*6+(book.source==="Original"?5:0)
    -(book.id.startsWith("directory-")?3:0)
    +(book.updated && Date.now()-Date.parse(book.updated)<180*86400000?2:0)
    +(scan ? 8-scan.report.score:0);
  const why = [category && book.category+" match", ...terms, book.source==="Original" && "Reusable workflow"]
    .filter(Boolean).join(" · ") || "Available in "+book.route;
  return {book,score,why,badge:scan ? risk(scan.report.score)+" risk":"Unscanned"};
}

async function live(s:StudioState, collect:(rows:Book[])=>void){
  s.setLogs([]);
  const response = await fetch("/api/live?q="+encodeURIComponent(s.query.trim()),{signal:AbortSignal.timeout(90000)});
  if(!response.ok || !response.body) throw Error("Search unavailable. Use 2–72 simple characters or retry later.");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer="";
  while(true){
    const {value,done}=await reader.read();
    if(done) break;
    const lines=(buffer+value).split("\n");
    buffer=lines.pop()!;
    for(const line of lines){
      const data:{message:string;rows:Book[]}=JSON.parse(line);
      collect(data.rows);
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
  const [index,move]=useState(0);
  const [list,toggle]=useState(false);
  const [category,filter]=useState("");
  const [found,setFound]=useState<Book[]>([]);
  const start=useRef(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const terms=s.query.trim().toLowerCase().split(/[\s-]+/).filter(Boolean);
  const rows=s.books.filter(b=>(!category||b.category===category) &&
    (found.some(x=>x.hash===b.hash)||terms.every(term=>
      [b.name,b.category,b.description,b.source].join(" ").toLowerCase().includes(term))))
    .map(b=>rank(b,s)).sort((a,b)=>b.score-a.score);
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
  const offset=list?Math.floor(current/10)*10:Math.max(0,current-5);
  return <>
    <h2>Explore {rows.length} {rows.length===1?"skill":"skills"}</h2>
    <div className="toolbar">
      <input type="search" placeholder="Search skills" disabled={!!s.busy} aria-label="Search skills" maxLength={72}
        value={s.query} onChange={e=>{setFound([]);s.setQuery(e.target.value);move(0);s.setLogs([])}}/>
      <select aria-label="Filter category" value={category} onChange={e=>{filter(e.target.value);move(0)}}>
        <option value="">All categories</option>
        {[...new Set(s.books.map(b=>b.category))].map(c=><option key={c}>{c}</option>)}
      </select>
      <button className="chip" onClick={()=>toggle(!list)}>{list?"Shelf view":"List view"}</button>
      <button className="chip" disabled={!!s.busy||s.query.trim().length<2}
        onClick={()=>{move(0);filter("");setFound([]);s.run("Searching public sources…",()=>live(s,
          matches=>setFound(old=>Array.from(new Map([...old,...matches].map(b=>[b.hash,b])).values()))))}}>Search online ↗</button>
    </div>
    <p>Online search shares search terms only. Your questionnaire stays in this tab until you build.</p>
    {!terms.length && !category && <section className="recipe">
      <small>STARTER PAIR · WEEKLY UPDATE</small>
      <h3>Try a two-skill workflow</h3>
      <div className="duo"><b>01 · Define a goal<small>OpenAI</small></b><strong>+</strong>
        <b>02 · Internal communications<small>Anthropic</small></b></div>
      <p>Pick the next milestone, then turn it into an update for your team.</p>
      <button className="chip" disabled={!!s.busy||!s.books.length} onClick={()=>{
        const pair=s.books.filter(b=>["openai-define-goal","anthropics-internal-comms"].includes(b.id));
        if(pair.length!==2)return s.setError("The example needs both official library entries.");
        s.setSelected(pair);
        if(!s.answers.task)s.setAnswers({...s.answers,task:"Write a weekly project update and set a clear next goal."});
      }}>{["openai-define-goal","anthropics-internal-comms"].every(id=>s.selected.some(x=>x.id===id))?"✓ Pair selected":"Select this pair"}</button>
      <button className="plain" disabled={!s.selected.length} onClick={()=>document.querySelector(".selection")?.scrollIntoView({block:"center"})}>Review selection ({s.selected.length}) ↓</button>
      <p>Selecting this pair replaces your selection. Scan both to check reuse rights.</p>
    </section>}
    {s.logs.length>0 && <article className="paper discovery">
      <h3>Search preview · {found.length} matches</h3>
      <p>Check the source before selecting. The local index includes a headless snapshot of the public skills.sh leaderboard. Live results appear as each provider replies.</p>
      <div className="passages">{found.map(b=><section key={b.hash}>
        <b>{b.name}</b> · {b.source} <small>{b.route}</small>
        <p>{b.description}</p>
        <button className="chip" onClick={()=>select(b)}>{checked(b)?"Remove":"Select"} {b.name}</button>
        {b.url && <a className="plain" href={b.url} target="_blank" rel="noreferrer">View source ↗</a>}
      </section>)}</div>
      <details><summary>Search activity</summary>{s.logs.map((log,i)=><p key={i}>{log}</p>)}</details>
    </article>}
    {book ? <>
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
      </div> : rows.slice(offset,offset+10).map(({book:b,badge},i)=>
        <button key={b.id} className="line" aria-pressed={b===book} onClick={()=>move(offset+i)}>
          <b>{b.name}</b><span>{b.source}</span>{badge}</button>)}
      <div className="actions">
        <button className="chip" disabled={current===0} onClick={()=>shift(list?-10:-1)}>← Previous</button>
        {current+1} / {rows.length}
        <button className="chip" disabled={current===rows.length-1} onClick={()=>shift(list?10:1)}>Next →</button>
      </div>
      <article className="paper">
        <small>{item.why} · {item.badge}</small>
        <p>{book.source} · {s.scans.find(r=>r.name===book.name && r.source===book.source)?.license || book.license}</p>
        <h3>{book.name}</h3><p>{book.description}</p>
        <div className="toolbar">
          <button className="button" onClick={()=>select(book)}>{checked(book)?"Remove skill":"Select skill"}</button>
          <button className="plain" onClick={()=>dialog.current?.showModal()}>Read more</button>
        </div>
      </article>
      <dialog ref={dialog} className="paper">
        <button className="chip" onClick={()=>dialog.current?.close()}>Close ×</button>
        <h3>{book.name}</h3><p>{book.description}</p>
        <p>{book.source} · {book.route} · {book.license}</p>
        <p>{book.updated && book.stars!==undefined ? book.stars.toLocaleString()+" repo stars · Last push "+book.updated:"No repository metrics"}</p>
        <p>{book.tools || "Check upstream requirements before use."}</p>
        <p>{book.source==="Original"?"Markdown for Claude Code, Codex or Cursor":"Eligible passages can be reused after scanning the source and checking its license."}</p>
        {book.url && <a className="plain" href={book.url} target="_blank" rel="noreferrer">View source ↗</a>}
      </dialog>
    </> : <p>No matches. Clear the filters or try a public search.</p>}
    <div className="toolbar selection">
      {s.selected.map(b=><button className="chip" key={b.id} onClick={()=>select(b)}>{b.name} ×</button>)}
      <button className="button" disabled={!!s.busy || !s.selected.length} onClick={()=>s.run("Scanning selection…",async()=>{
        s.go("scan");
        const failures=[];
        for(const b of s.selected){
          try { s.addScan(await api<Scan>("scan",{key:b.id,url:b.url||""})); }
          catch(e){failures.push(b.name+": "+(e instanceof Error ? e.message:"Unavailable"))}
        }
        if(failures.length)throw Error(failures.join(" · "));
      })}>Scan selected ({s.selected.length}) →</button>
    </div>
  </>;
}
