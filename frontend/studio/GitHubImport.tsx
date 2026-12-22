import {useState} from "react";
import {api,Props,Scan} from "./state";

export function GitHubImport({s,onScan}:Props&{onScan?:()=>void}){
  const [url,change]=useState("");
  const [choices,list]=useState<{name:string;url:string}[]>([]);
  const [folder,choose]=useState("");
  async function scan(link:string){
    const result=await api<Scan>("scan",{url:link});
    s.addScan(result);
    onScan?.()
  }
  return <div className="repo-import">
    <label>Public GitHub folder<input type="url" placeholder="https://github.com/owner/repo"
      value={url} onChange={e=>{list([]);choose("");change(e.target.value)}}/></label>
    {choices.length?<><label>Choose a folder to scan<select value={folder} onChange={e=>choose(e.target.value)}>
      <option value="">Select one of {choices.length} skills</option>
      {choices.map(c=><option key={c.url} value={c.url}>{c.name}</option>)}
    </select></label>
    <button className="button" disabled={!folder||!!s.busy} onClick={()=>s.run("Scanning folder…",()=>scan(folder))}>Scan selected folder</button></>:
    <button className="button" disabled={!url.trim()||!!s.busy} onClick={()=>s.run("Inspecting repository…",async()=>{
      const options=await api<typeof choices>("locate",{url:url.trim()});
      if(options.length)list(options);else await scan(url.trim());
    })}>Scan link</button>}
  </div>
}
