"use client";
import {useEffect,useState} from "react";
import {Logo} from "../../components/Identity";
import {saveDocument} from "../../studio/DocumentExport";
import {Landscape} from "./Landscape";
import "./admin.css";

type Batch={category:string;keywords:string;limit:number;links:string};
type Template={title:string;goal:string;method:string};
type Config={headline:string;intro:string;accent:string;batches:Batch[];templates:Template[]};
type Dashboard={settings:Config;previous:Config|null;updated:number|null;version:number;
  counts:Record<string,number>;snapshot:{indexed:number;local:boolean;saved:number}};
type Preview={settings:Config;total:number;picks:{name:string;category:string;source:string}[]};
const steps=["Collections","Prompt templates","Homepage","Review"];
async function request<T>(path:string,body?:object):Promise<T>{
  const res=await fetch("/api/"+path,{method:body?"POST":"GET",cache:"no-store",
    headers:{"X-Workspace":"local","Content-Type":"application/json"},
    body:body?JSON.stringify(body):undefined});
  const data=await res.json();
  if(!res.ok)throw Error(res.status===403?"Administrator access required. Sign in again.":data.detail||"Request failed.");
  return data
}

export default function Admin(){
  const [dashboard,setDashboard]=useState<Dashboard>();
  const [draft,setDraft]=useState<Config>();
  const [preview,setPreview]=useState<Preview>();
  const [hosted,host]=useState(false);
  const [step,go]=useState(0);
  const [pending,busy]=useState(true);
  const [message,say]=useState("");
  const [error,warn]=useState("");
  async function run(action:()=>Promise<void>){
    busy(true);warn("");say("");
    try{await action()}catch(e){warn(e instanceof Error?e.message:"Please try again.")}
    finally{busy(false)}
  }
  async function load(){
    const data=await request<Dashboard>("admin");
    setDashboard(data);setDraft(data.settings);setPreview(undefined)
  }
  useEffect(()=>{
    run(async()=>{
      const session=await request<{username:string;hosted:boolean}>("session");
      host(session.hosted);
      if(session.username==="owner")await load()
    })
    function restore(e:PageTransitionEvent){if(e.persisted)location.reload()}
    window.addEventListener("pageshow",restore);
    return ()=>window.removeEventListener("pageshow",restore)
  },[]);
  const notice=<>{error&&<p className="failure" role="alert">{error}</p>}
    {(message||pending)&&<p role="status">{pending?"Updating…":message}</p>}</>;
  const logout=hosted?<form method="post" action="/logout"><button>Sign out ↗</button></form>:
    <button onClick={()=>run(async()=>{
      const result=await fetch("/api/account/logout",{method:"POST"});
      if(!result.ok)throw Error("Sign out failed.");
      location.replace("/admin")
    })}>Sign out ↗</button>;
  if(!dashboard||!draft)return <main className="console gate">
    <section className="vista"><Landscape/><div><small>SKILLBOUND　 /　 PRIVATE STUDIO</small>
      <h1>Workshop<br/>control.</h1></div></section>
    <section className="gate-form">
      <Logo/><h2>Administrator sign in</h2>
      {hosted?<><p>Sign out of your member account and use the site owner login.</p>{logout}</>:
      <form onSubmit={e=>{
        e.preventDefault();
        const form=e.currentTarget;
        const data=new URLSearchParams({password:String(new FormData(form).get("password")||"")});
        form.reset();
        run(async()=>{
          const r=await fetch("/api/account/login",{method:"POST",body:data});
          if(!r.ok)throw Error(r.status===429?"Too many attempts. Try again in a minute.":"Unable to sign in. Check your password.");
          await load()
        })
      }}>
        <label>Private password<input name="password" autoComplete="current-password" type="password" required maxLength={72}/></label>
        <button className="solid" disabled={pending}>Open dashboard →</button>
      </form>}
      {notice}<a href="/">← Return to Skillbound</a>
    </section>
  </main>;
  const {snapshot,counts,version}=dashboard;
  function edit(patch:Partial<Config>){
    setDraft({...draft!,...patch});setPreview(undefined);say("");warn("")
  }
  function batch(i:number,patch:Partial<Batch>){
    edit({batches:draft!.batches.map((b,n)=>n===i?{...b,...patch}:b)})
  }
  function check(){
    go(3);
    run(async()=>setPreview(await request<Preview>("admin/preview",{version,settings:draft})))
  }
  function publish(){
    run(async()=>{
      await request("admin/publish",{version,settings:draft});
      await load();go(0);say("Published. Open the website to view the changes.")
    })
  }
  async function importFile(file:File){
    if(file.size>300000)throw Error("Choose a preset under 300 KB.");
    const settings=JSON.parse(await file.text());
    const result=await request<Preview>("admin/preview",{version,settings});
    setDraft(result.settings);setPreview(result);go(3)
  }
  return <main className="console panel">
    <div className="topbar"><Logo/><a href="/" target="_blank" rel="noreferrer">View site ↗</a>{logout}</div>
    <section className="vista"><Landscape/><div><small>ADMINISTRATION　 /　 REVISION {version}</small>
      <h1>Catalog studio</h1><p>{dashboard.updated?"Published "+new Date(dashboard.updated*1000).toLocaleString():"Create your first collection."}</p>
    </div></section>
    <div className="metrics">
      {[[snapshot.indexed.toLocaleString("en-US"),"Indexed skills"],[Object.keys(counts).length,"Source categories"],
        [draft.batches.length,"Draft collections"],[draft.templates.length,"Custom prompts"]].map(([v,k])=>
        <div key={k}><strong>{v}</strong><span>{k}</span></div>)}
    </div>
    <div className="admin-grid">
      <aside>
        <small>WORKSPACE</small>
        {steps.map((name,i)=><button key={name} aria-pressed={i===step} disabled={pending}
          onClick={()=>i===3?check():go(i)}><span>0{i+1}</span>{name}</button>)}
        <hr/><small>PRESETS</small>
        <button onClick={()=>saveDocument("skillbound-settings.json",JSON.stringify(draft,null,2),"application/json")}>Export settings ↓</button>
        <label className="file-link">Import settings ↑<input type="file" accept=".json" disabled={pending} onChange={e=>{
          const file=e.target.files?.[0];e.target.value="";if(file)run(()=>importFile(file))}}/></label>
        {dashboard.previous&&<button disabled={pending} onClick={()=>{edit(dashboard.previous!);go(0);say("Previous settings loaded as a draft.")}}>Restore previous draft</button>}
      </aside>
      <div className="board">
        <div className="bar"><h2>{steps[step]}</h2>
          {step<3?<button className="solid" disabled={pending} onClick={check}>Preview changes →</button>:
          <button className="solid" disabled={pending||!preview} onClick={publish}>Publish changes ↑</button>}</div>
        {notice}
        <fieldset disabled={pending}>
        {step===0&&<>
          <p>Pin skills to the top of the shelf and include them in Find. Rules run again when the index refreshes.</p>
          <div className="tags">{Object.entries(counts).sort().map(([category,n])=>
            <button key={category} disabled={draft.batches.length>=12} onClick={()=>edit({batches:[...draft.batches,{category,keywords:"",links:"",limit:6}]})}>
              + {category} <span>{n.toLocaleString("en-US")}</span></button>)}</div>
          {draft.batches.map((b,i)=><section className="slot" key={i}>
            <div className="bar"><small>COLLECTION {i+1}</small><button onClick={()=>edit({batches:draft.batches.filter((_,n)=>n!==i)})}>Remove ×</button></div>
            <div className="row"><label>Category<input value={b.category} maxLength={40} onChange={e=>batch(i,{category:e.target.value})}/></label>
              <label>Automatic picks · 0–30<input type="number" min={0} max={30} value={b.limit} onChange={e=>batch(i,{limit:Number(e.target.value)})}/></label></div>
            <label>Match any keyword<input value={b.keywords} placeholder="design, accessibility, typography" maxLength={180} onChange={e=>batch(i,{keywords:e.target.value})}/></label>
            <label>Public links · one per line<textarea rows={4} value={b.links} maxLength={18000} placeholder="Paste GitHub skill folder or skills.sh links" onChange={e=>batch(i,{links:e.target.value})}/></label>
            <p>Links are added alongside automatic picks. Use 0 for links only. A new category needs direct links.</p>
          </section>)}
          <section className="slot"><h3>Directory refresh</h3>
            <p>Snapshot dated {new Date(snapshot.saved*1000).toLocaleString()}. Refresh updates the public index using the published rules.</p>
            {snapshot.local?<button className="outline" onClick={()=>run(async()=>{
              const r=await request<{cached:boolean}>("snapshot",{});
              const next=await request<Dashboard>("admin");
              if(next.version===version)setDashboard(next);
              setPreview(undefined);say(r.cached?"Using the snapshot saved within the last hour.":"Directory refreshed.")
            })}>Refresh skills.sh ↻</button>:<p>Rebuild the hosted release to update the index.</p>}
          </section>
        </>}
        {step===1&&<>
          <p>Add up to six templates alongside the built-in prompts. Each one gets its own gallery entry.</p>
          <button className="outline" disabled={draft.templates.length>=6} onClick={()=>edit({templates:[...draft.templates,{title:"",goal:"",method:""}]})}>+ New template</button>
          {draft.templates.map((t,i)=><section className="slot" key={i}>
            <button onClick={()=>edit({templates:draft.templates.filter((_,n)=>i!==n)})}>Remove ×</button>
            {(["title","goal","method"] as const).map((key,j)=><label key={key}>{["Title","Sample goal","Instructions"][j]}
              <textarea rows={j?3:1} maxLength={j?900:50} value={t[key]} onChange={e=>edit({templates:draft.templates.map((other,n)=>i===n?{...other,[key]:e.target.value}:other)})}/>
            </label>)}
          </section>)}
        </>}
        {step===2&&<>
          <label>Welcome card headline<input maxLength={65} value={draft.headline} onChange={e=>edit({headline:e.target.value})}/></label>
          <label>Introduction<textarea rows={3} maxLength={180} value={draft.intro} onChange={e=>edit({intro:e.target.value})}/></label>
          <small>SITE ACCENT</small>
          <div className="tags">{["Honey","Apricot","Mint","Lilac"].map(v=><button key={v} data-tone={v} aria-pressed={draft.accent===v} onClick={()=>edit({accent:v})}>{v}</button>)}</div>
        </>}
        {(step===2||step===3)&&<section className="slot" data-tone={draft.accent}><h3>{draft.headline}</h3><p>{draft.intro}</p></section>}
        {step===3&&preview&&<>
          <p>Publishing replaces the current settings. {preview.total.toLocaleString()} indexed skills · {preview.picks.length} featured picks · {draft.templates.length} custom prompts.</p>
          {draft.templates.map(t=><details key={t.title}><summary>{t.title}</summary><p>{t.goal}</p><p>{t.method}</p></details>)}
          <p>Source links are public listings. Review each license and scan before reuse.</p>
          {preview.picks.map((b,i)=><div className="entry" key={i}><b>{b.name}</b><span>{b.category} · {b.source}</span></div>)}
        </>}
        </fieldset>
      </div>
    </div>
  </main>
}
