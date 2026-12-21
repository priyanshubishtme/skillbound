import {useEffect,useState} from "react";
import {api,Book,Props} from "./state";

type SnapshotInfo={admin:boolean;indexed:number;leaders:number;local:boolean;cached?:boolean;saved:number};

export function Snapshot({s,reload}:Props&{reload:()=>void}){
  const [status,set]=useState<SnapshotInfo>();
  const [failed,error]=useState(false);
  useEffect(()=>{
    if(s.page==="library"&&!status)api<SnapshotInfo>("snapshot").then(set).catch(()=>error(true))
  },[s.page,status]);
  return <details className="index-details">
    <summary>skills.sh · Directory import {status?"· "+status.indexed.toLocaleString("en-US")+" skills indexed":""}</summary>
    <p>The server reads the public leaderboard without running its scripts and collects public sitemap links. It saves metadata only. Live discovery searches providers with your keywords.</p>
    {failed&&<p>Snapshot unavailable. Try the full directory.</p>}
    {status&&<>
      <p>{status.leaders} leaderboard links · Snapshot file dated {new Date(status.saved*1000).toLocaleString()}</p>
      {status.local&&!status.admin?<a className="plain" href="/admin">Sign in as administrator to refresh →</a>:status.local?<button className="chip" disabled={!!s.busy} onClick={()=>s.run("Reading skills.sh directory…",async()=>{
        const next=await api<SnapshotInfo>("snapshot",{});
        set(next);
        if(!next.cached){
          const featured=await api<Book[]>("library");
          s.setBooks(old=>[...featured,...old.filter(row=>row.id.startsWith("remote-"))])
        }
        reload()
      })}>Refresh skills.sh index</button>:<p>Hosted snapshots update when the maintainer rebuilds the site.</p>}
      <p role="status">{status.cached===true?"Using the saved snapshot from the last hour.":status.cached===false?"Search index updated.":"At most one refresh per hour."}</p>
    </>}
  </details>
}
