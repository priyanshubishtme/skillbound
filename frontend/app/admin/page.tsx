"use client";
import {useEffect,useState} from "react";
import {Logo} from "../../components/Identity";
import {saveDocument} from "../../studio/DocumentExport";

import "./admin.css";

type Batch={category:string;keywords:string;limit:number;links:string};
type Template={title:string;goal:string;method:string};
type Config={headline:string;intro:string;accent:string;batches:Batch[];templates:Template[]};
type Changes={added:number;removed:number;categories:Record<string,number>;saved:number;
  examples:{name:string;category:string;source:string}[]};
type Invite={open:boolean;expires:number|null;code?:string};
type Dashboard={recent?:Changes;invitation?:Invite}&{settings:Config;previous:Config|null;updated:number|null;version:number;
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

type Member={name:string;enabled:boolean};
function Members(){
  const [rows,set]=useState<Member[]>([]);
  const [query,filter]=useState("");
  const [pending,wait]=useState(false);
  const [notice,say]=useState("");
  const [loaded,ready]=useState(false);
  const [offset,turn]=useState(0);
  async function load(){
    wait(true);
    try{set(await request<Member[]>("admin/members"));ready(true);say("")}
    catch{say("Could not load members. Retry or check database permissions.")}
    finally{wait(false)}
  }
  async function change(row:Member){
    if(row.enabled&&!confirm("Disable "+row.name+" and sign them out? Their saved skills will remain."))return;
    wait(true);
    try{
      const next=await request<Member>("admin/members",{name:row.name,enabled:!row.enabled});
      set(old=>old.map(m=>m.name===next.name?next:m));
      say(next.name+(next.enabled?" can sign in again.":" has been signed out and disabled."))
    }catch{say("Could not confirm the change. Refresh the list before trying again.")}
    finally{wait(false)}
  }
  const matches=rows.filter(m=>m.name.includes(query.toLowerCase().trim()));
  return <details className="board member-access" onToggle={e=>{if(e.currentTarget.open&&!loaded&&!pending)void load()}}>
    <summary>Member access {loaded&&" · "+rows.length}</summary>
    <p>Manage existing accounts. Disabling a member ends their sessions and keeps their saved skills. The owner is excluded.</p>
    <div className="actions">
      <input type="search" aria-label="Search members" placeholder="Search by username" value={query} onChange={e=>{filter(e.target.value);turn(0)}}/>
      <button className="outline" disabled={pending} onClick={()=>{turn(0);void load()}}>Refresh members</button>
    </div>
    <p role="status">{pending?"Updating members…":notice}</p>
    {loaded&&!matches.length&&<p>{rows.length?"No matching usernames.":"No member accounts yet."}</p>}
    {matches.slice(offset,offset+8).map(m=><div key={m.name} className="entry">
      <b>{m.name}</b><span>{m.enabled?"Active":"Disabled"}</span>
      <button className="outline" disabled={pending} onClick={()=>change(m)}>{m.enabled?"Disable":"Enable"}</button>
    </div>)}
    {matches.length>8&&<div className="actions"><button disabled={!offset} onClick={()=>turn(offset-8)}>Previous</button>
      {offset+1}–{Math.min(offset+8,matches.length)} of {matches.length}
      <button disabled={offset+8>=matches.length} onClick={()=>turn(offset+8)}>Next</button></div>}
  </details>
}

export default function Admin(){
  const [dashboard,setDashboard]=useState<Dashboard>();
  const [draft,setDraft]=useState<Config>();
  const [preview,setPreview]=useState<Preview>();
  const [access,setAccess]=useState<"checking"|"owner"|"member"|"local">("checking");
  const [hosted,host]=useState(false);
  const [step,go]=useState(-1);
  const [syncing,sync]=useState(false);
  const [visible,show]=useState(false);
  const [link,setLink]=useState("");
  const [topic,setTopic]=useState("");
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
      if(session.username==="owner"){
        setAccess("owner");
        await load();
      }else setAccess(session.hosted?"member":"local");
    })
    function restore(e:PageTransitionEvent){if(e.persisted)location.reload()}
    window.addEventListener("pageshow",restore);
    return ()=>window.removeEventListener("pageshow",restore)
  },[]);
  const notice=<>{error&&<p className="failure" role="alert">{error}</p>}
    {(message||pending)&&<p role="status">{syncing?"Checking skills.sh and rebuilding search. This can take up to two minutes.":pending?"Updating…":message}</p>}</>;
  const logout=hosted?<form method="post" action="/logout"><button>Sign out ↗</button></form>:
    <button onClick={()=>run(async()=>{
      const result=await fetch("/api/account/logout",{method:"POST"});
      if(!result.ok)throw Error("Sign out failed.");
      location.replace("/admin")
    })}>Sign out ↗</button>;
  if(!dashboard&&(access==="checking"||access==="owner"))return <main className="console admin-loading">
    <Logo/>
    <h1>Owner dashboard</h1>
    {!error&&<progress aria-label="Loading dashboard"/>}
    {error?<><p role="alert">{error}</p><button className="solid" onClick={()=>location.reload()}>Retry</button></>
      :<p role="status">{access==="checking"?"Checking access…":"Loading your dashboard…"}</p>}
  </main>;
  if(!dashboard||!draft)return <main className="console gate">
    <section className="trail" aria-label="A hiker and a library robot exploring an alpine lake at sunset"/>
    <section className="gate-form">
      <Logo/><div><small>SKILLBOUND ADMIN</small><h2>Welcome back.</h2><p>Sign in to manage skills and prompts.</p></div>
      {hosted?<><p>Sign out of your member account and use the site owner login.</p>{logout}</>:
      <form onSubmit={e=>{
        e.preventDefault();
        const form=e.currentTarget;
        const data=new URLSearchParams({password:String(new FormData(form).get("password")||"")});
        form.reset();
        run(async()=>{
          const r=await fetch("/api/account/login",{method:"POST",body:data});
          if(!r.ok)throw Error(r.status===429?"Too many attempts. Try again in a minute.":"Unable to sign in. Check your password.");
          setAccess("owner");
          await load()
        })
      }}>
        <label>Private password<input name="password" autoComplete="current-password" type={visible?"text":"password"} required maxLength={72}/></label>
        <button type="button" aria-pressed={visible} onClick={()=>show(!visible)}>{visible?"Hide":"Show"} password</button>
        <button className="solid" disabled={pending}>Open dashboard →</button>
      </form>}
      {notice}<footer className="topbar"><a href="/dashboard">Dashboard</a><a href="/guide">Guide ↗</a></footer>
    </section>
  </main>;
  const {snapshot,counts,version}=dashboard;
  const recent=dashboard.recent;
  const dirty=JSON.stringify(draft)!==JSON.stringify(dashboard.settings);
  function invitation(action:"create"|"close"){
    if(dashboard?.invitation?.open&&!confirm("This will invalidate the current invitation. Continue?"))return;
    run(async()=>{
      const invite=await request<Invite>("admin/invites/"+action,{});
      setDashboard(prev=>prev&&({...prev,invitation:{open:invite.open,expires:invite.expires}}));
      setLink(invite.code?location.origin+"/signup#invite="+invite.code:"");
      say(invite.open?"Invitation created. Copy the link before leaving this page.":"Registration closed. Existing accounts still work.")
    })
  }
  function navigate(target:number){go(target);window.scrollTo(0,0)}
  function refresh(){
    sync(true);
    run(async()=>{
      try{
        const result=await request<{cached:boolean;report?:Changes;saved:number;history?:boolean}>("snapshot",{});
        const next=await request<Dashboard>("admin");
        if(next.version!==version)throw Error("Settings changed. Export any drafts and reload.");
        setDashboard(result.report?{...next,recent:{...result.report,saved:result.saved}}:next);
        setPreview(undefined);
        say(result.cached?"Already checked within the last hour. No new request sent. Next check available at "+new Date((result.saved+3600)*1000).toLocaleTimeString():
          "Search updated. "+result.report?.added+" added, "+result.report?.removed+" removed."+(result.history===false?" Report could not be saved.":""))
      }finally{sync(false)}
    })
  }
  function suggest(name:string){
    const subject=name.trim().replaceAll("-"," ").slice(0,42);
    edit({templates:[...draft!.templates,{title:subject,goal:"Review my project for "+subject+" and recommend the most important improvement.",
      method:"Ask for the relevant files, intended audience and constraints. Check the provided examples against "+subject+" requirements. For each issue, cite the evidence, show a concrete fix and give a verification step. Flag missing context."}]});
    navigate(1);say("Draft added below. Edit the goal and instructions before publishing.")
  }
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
      await load();go(-1);say("Published. Reload the website to see your changes.")
    })
  }
  async function importFile(file:File){
    if(file.size>300000)throw Error("Choose a preset under 300 KB.");
    const settings=JSON.parse(await file.text());
    const result=await request<Preview>("admin/preview",{version,settings});
    setDraft(result.settings);setPreview(result);go(3)
  }
  return <main id="top" className="console panel">
    <div className="topbar"><Logo/><a href="/dashboard">Dashboard</a><a href="/account">Account</a><a href="/guide">Guide</a>{logout}</div>
    {step===-1?<div className="overview">
      <section className="vista"><div>
        <small>CATALOG OVERVIEW　 /　 REVISION {version}</small>
        <h1>Library updates</h1>
        <p>Directory saved {new Date(snapshot.saved*1000).toLocaleString()}</p>
        {snapshot.local?<button className="solid" disabled={pending} onClick={refresh}>
          {syncing?"Checking skills.sh…":"↻ Update skills now"}</button>:<a className="solid" href="#customize">Add skills by link ↓</a>}
      </div></section>
      {notice}
      <div className="metrics">
        {[[snapshot.indexed.toLocaleString("en-US"),"Indexed skills"],[Object.keys(counts).length,"Categories"],
          [dashboard.settings.batches.length,"Live collections"],[dashboard.settings.templates.length,"Custom prompts"]].map(([v,k])=>
          <div key={k}><strong>{v}</strong><span>{k}</span></div>)}
      </div>
      <Members/>
      {dashboard.invitation&&<section className="board invite-tools">
        <div className="bar"><h3>Member invitations</h3>
          <b>{dashboard.invitation.open?(dashboard.invitation.expires?"Open until "+new Date(dashboard.invitation.expires*1000).toLocaleString():"Open via Render"):"Registration closed"}</b></div>
        <p>Share one private link with your team for seven days. Anyone with it can join as a member. Creating another link replaces the previous code.</p>
        <div className="actions">
          <button className="solid" disabled={pending} onClick={()=>invitation("create")}>{dashboard.invitation.open?"Replace invite link":"Create invite link"}</button>
          {dashboard.invitation.open&&<button className="outline" disabled={pending} onClick={()=>invitation("close")}>Close registration</button>}
        </div>
        {link&&<div><label>Private invitation link<input readOnly value={link} onFocus={e=>e.target.select()}/></label>
          <button className="outline" onClick={async()=>{
            try{await navigator.clipboard.writeText(link);say("Link copied. Share it privately.")}
            catch{warn("Select the link above and copy it manually.")}
          }}>Copy invite link</button></div>}
      </section>}
      <section className="board" id="customize"><small>OWNER ONLY</small><h3>Edit the site</h3>
        <div className="actions">
          {["Add skills or technologies","Edit prompt templates","Edit homepage"].map((action,i)=>
            <button className="outline" key={action} disabled={pending} onClick={()=>navigate(i)}>{action} →</button>)}
          {dirty&&<button disabled={pending} className="solid" onClick={check}>Review unsaved changes →</button>}
        </div>
        <p>Skill updates leave prompts and homepage text alone. Draft a prompt from a new listing or enter a technology below.</p>
        <form className="actions" onSubmit={e=>{e.preventDefault();suggest(topic)}}>
          <input aria-label="Technology or task" placeholder="e.g. React accessibility" value={topic} maxLength={42} onChange={e=>setTopic(e.target.value)}/>
          <button className="solid" disabled={pending||!topic.trim()||draft.templates.length>=6}>Draft prompt →</button>
        </form>
        {draft.templates.length>=6&&<p>Six custom prompts in use. Edit an existing template to make room.</p>}
        <details><summary>Backup and restore</summary>
          <p>Export downloads your current settings as JSON. Import opens a saved JSON file as a replacement draft. It goes live only when you publish. Skill files and passwords are excluded.</p>
          <button disabled={pending} onClick={()=>saveDocument("skillbound-settings.json",JSON.stringify(draft,null,2),"application/json")}>Export settings ↓</button>
          <label className="file-link">Import settings ↑<input type="file" accept=".json" disabled={pending} onChange={e=>{
            const file=e.target.files?.[0];e.target.value="";if(file)run(()=>importFile(file))}}/></label>
          {dashboard.previous&&<button disabled={pending} onClick={()=>{edit(dashboard.previous!);navigate(0);say("Previous settings loaded as a draft.")}}>Restore previous draft</button>}
        </details>
      </section>
      <div className="summary">
        <div className="board">
          <small>SKILLS.SH</small><h3>Latest directory changes</h3>
          {recent?<><p>{new Date(recent.saved*1000).toLocaleString()}</p>
            <strong>+{recent.added} added　−{recent.removed} removed</strong>
            <div className="changes">{Object.entries(recent.categories).map(([name,n])=><span key={name}>{name} +{n}</span>)}</div>
            <details><summary>Sample of new listings ({recent.examples.length})</summary>
            {recent.examples.map((r,i)=><div className="entry" key={i}><b>{r.name}</b>
              <span>{r.source}</span><button disabled={pending||draft.templates.length>=6} onClick={()=>suggest(r.name)}>Draft prompt →</button></div>)}</details>
          </>:<p>No update report yet. The first fresh directory check will show changes here.</p>}
          <p>{snapshot.local?"Update skills now checks the public directory, adds new links to search, removes outdated listings and reapplies your published filters. It reuses results for one hour.":"This hosted site uses a bundled directory. Rebuild to refresh skills.sh or add links below."}</p>
          <a href="/library" target="_blank" rel="noreferrer">View library ↗</a>
        </div>
        <div className="board">
          <details open><summary>Skills by category · {Object.keys(counts).length} categories</summary>
          {Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([name,n])=><div className="meter" key={name}>
            <div className="bar"><b>{name}</b><span>{n.toLocaleString("en-US")}</span></div>
            <progress aria-label={name} max={snapshot.indexed||1} value={n}/> <small>{(100*n/(snapshot.indexed||1)).toFixed(1)}% of directory</small>
          </div>)}
          </details>
        </div>
      </div>

    </div>:<div className="admin-grid">
      <aside>
        <button disabled={pending} onClick={()=>navigate(-1)}>← Overview</button>
        {steps.map((name,i)=><button key={name} aria-pressed={i===step} disabled={pending}
          onClick={()=>i===3?check():navigate(i)}><span>0{i+1}</span>{name}</button>)}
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
            <p>Use Update skills now on the overview to refresh published rules.</p>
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
    </div>}
    <footer className="topbar"><a href="/dashboard">Dashboard</a><a href="/guide">Guide</a><a href="#top">Back to top ↑</a></footer>
  </main>
}
