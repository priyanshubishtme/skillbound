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
    <div className="brief-row"><h2>{user?.username?"Welcome, "+user.username:"Your workspace"}</h2>
      <div className="toolbar">
        {stats?.admin&&<a className="chip" href="/admin">Administration ↗</a>}
        <button className="chip" onClick={()=>s.go("settings")}>Account</button>
        {user?.hosted&&<form method="post" action="/logout"><button className="plain">Sign out</button></form>}
      </div>
    </div>
    <div className="desk-cards">{routes.map(([page,text,image])=>
      <button key={page} onClick={()=>s.go(page)}>
        <img src={"/"+image+".webp"} alt=""/><b>{toolHeading(page)} ↗</b>{text}
      </button>)}</div>
    <section className="desk-library">
      <div><small>SKILL LIBRARY</small>
        <h3>{stats?stats.indexed.toLocaleString("en-US")+" indexed skills":"Browse the full directory"}</h3>
        <p>{stats?.featured?.toLocaleString("en-US")} featured · {s.selected.length} selected · {s.scans.length} scanned in this tab</p>
      </div>
      <button className="button" onClick={()=>{s.setDirectoryIntent({query:"",category:""});s.go("library")}}>Full directory →</button>
      <button className="chip" onClick={()=>s.go("library")}>Open library</button>
    </section>
    <div className="desk-links">
      {(["prompts","brief","design","research","reports"] as Page[]).map(p=>
        <button key={p} onClick={()=>s.go(p)}>{toolHeading(p)} →</button>)}
      <a href="/guide" target="_blank" rel="noopener">Field guide ↗</a>
      <a href="/#faq" target="_blank" rel="noopener">FAQs ↗</a>
    </div>
  </>
}
