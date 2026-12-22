import {useEffect,useState} from "react";
import {api,Props,Page} from "./state";
import {toolHeading} from "./pages";

const routes:[Page,string,string][]=[
  ["find","Find matches for a task or search online.","atlas"],
  ["scan","Inspect a GitHub link, file or folder.","night"],
  ["build","Write instructions and export a checked ZIP.","agent-960"],
  ["test","Compare answers with and without your skill.","flight"]
];
export function Dashboard({s}:Props){
  const [stats,setStats]=useState<{featured:number;indexed:number;admin:boolean}>();
  const [user,identify]=useState<{username:string;hosted:boolean}>();
  useEffect(()=>{
    if(s.page!=="dashboard")return;
    api<NonNullable<typeof stats>>("snapshot").then(setStats).catch(()=>setStats(undefined));
    api<NonNullable<typeof user>>("session").then(identify).catch(()=>identify(undefined));
  },[s.page]);
  return <>
    {user?.username&&<div className="brief-row"><p className="desk-welcome">Welcome, {user.username}</p>
      <div className="toolbar">
        {stats?.admin&&<a className="chip" href="/admin">Administration ↗</a>}

        {user?.hosted&&<form method="post" action="/logout"><button className="plain">Sign out</button></form>}
      </div>
    </div>}
    <div className="desk-cards">{routes.map(([page,text,image])=>
      <button key={page} onClick={()=>s.go(page)}>
        <img src={"/"+image+".webp"} alt=""/><b>{toolHeading(page)} ↗</b>{text}
      </button>)}</div>
    <section className="desk-library">
      <div><small>SKILL LIBRARY</small>
        <h3>{stats?stats.indexed.toLocaleString("en-US")+" indexed skills":"Browse the full directory"}</h3>
        <p>Browse {stats?.featured?.toLocaleString("en-US")} featured skills or search the full directory. Select up to five to scan and combine.</p>
      </div>
      <button className="button" onClick={()=>{s.setDirectoryIntent({query:"",category:""});s.go("library")}}>Full directory →</button>
      <button className="chip" onClick={()=>s.go("library")}>Open library</button>
    </section>
    <h2>Prompts and research</h2>
    <div className="desk-links">
      {([
        ["prompts","Adapt an example for writing, coding or design.","Browse templates"],
        ["brief","Turn your task, context and constraints into a prompt.","Write a prompt"],
        ["design","Turn design requirements into an agent.md file.","Create instructions"],
        ["research","Choose a method and plan which sources to check.","Explore topics"]
      ] as [Page,string,string][]).map(([p,description,action],i)=>
        <button key={p} onClick={()=>s.go(p)}><small>0{i+1}</small><b>{toolHeading(p)}</b>
          <span>{description}</span><strong>{action} →</strong></button>)}
    </div>
    <button className="report-jump" onClick={()=>s.go("reports")}><b>Phishing reports ↗</b> Compare published measures across 249 countries and territories.</button>
  </>
}
