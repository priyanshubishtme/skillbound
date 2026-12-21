import {useEffect,useRef,useState} from "react";
import {Gallery} from "./Gallery";
import {api,Book,Props,Scan} from "./state";
import {DocumentExport} from "./DocumentExport";
import {Print} from "./Print";

type Topic={id:string;title:string;question:string;workflow:string;deliverable:string;query:string};
type Catalog={topics:Topic[];total:number};

export function Research({s}:Props){
  const [data,load]=useState<Catalog>();
  const [error,warn]=useState("");
  const [index,choose]=useState(0);
  const [edits,update]=useState<Record<string,string>>({});
  const [sources,change]=useState("");
  const [matches,results]=useState<{total:number;rows:Book[]}>();
  const [failed,fail]=useState(false);
  const ref=useRef<HTMLDivElement>(null);
  const topic=data?.topics[index];
  const active=s.page==="research";
  useEffect(()=>{
    if(!active||data)return;
    warn("");
    api<Catalog>("research").then(load).catch(e=>warn(e.message));
  },[active,data]);
  useEffect(()=>{
    if(!active||!topic)return;
    const abort=new AbortController();
    results(undefined);fail(false);
    const timer=setTimeout(async()=>{
      try{
        const r=await fetch("/api/directory?category=Research&q="+encodeURIComponent(topic.query),{signal:abort.signal});
        if(!r.ok)throw Error();
        const page=await r.json();
        if(!abort.signal.aborted)results(page);
      }catch{if(!abort.signal.aborted)fail(true)}
    },340);
    return ()=>{abort.abort();clearTimeout(timer)}
  },[active,topic]);
  if(!data||!topic)return <p>{error||"Opening the collection…"}</p>;
  const question=edits[topic.id]??topic.question;
  const checks="Cite sources for factual claims. Identify gaps, uncertainty and conflicting evidence. Never invent citations.";
  const plan={topic:topic.title,question,sources,method:topic.workflow,deliverable:topic.deliverable,checks};
  const markdown="# "+topic.title+"\n\n"+Object.entries(plan).slice(1).map(([k,v])=>
    "## "+k[0].toUpperCase()+k.slice(1)+"\n\n"+v).join("\n\n");
  const ready=!!question.trim();
  function directory(q:string){
    s.setQuery(q);s.setLogs([]);s.setDirectoryIntent({query:q,category:"Research"});s.go("library")
  }
  return <>
    <Gallery title="Research collection" labels={data.topics.map(t=>t.title)} active={index}
      select={choose} open={()=>ref.current?.scrollIntoView({block:"start"})} offset={3}/>
    <div className="toolbar">
      <label>Jump to a topic<select value={index} onChange={e=>choose(+e.target.value)}>
        {data.topics.map((t,i)=><option key={t.id} value={i}>{t.title}</option>)}
      </select></label>
      <button className="chip" onClick={()=>directory("")}>Browse all {data.total} research skills →</button>
    </div>
    <div className="design-grid" ref={ref}>
      <section className="paper">
        <small>RESEARCH PLAN　/　{topic.title}</small>
        <label>Your question<textarea rows={3} value={question} maxLength={850}
          onChange={e=>update({...edits,[topic.id]:e.target.value})}/></label>
        <label>Sources and scope<textarea rows={3} maxLength={450} value={sources}
          placeholder="Add the date range, population and approved references." onChange={e=>change(e.target.value)}/></label>
        <p><b>{topic.deliverable}</b></p>
        <p>{topic.workflow}</p>
        <p>{checks}</p>
        <button className="button" disabled={!ready||!!s.busy} onClick={()=>s.run("Checking the research workflow…",async()=>{
          const row=await api<Scan>("scan",{key:topic.id});
          s.addScan(row);
          s.setAnswers({...s.answers,task:question,goal:"Research",focus:topic.title,output:topic.deliverable,
            workflow:sources.trim()?"Use these sources and limits: "+sources:"",checks});
          s.go("build")
        })}>Scan and use in builder →</button>
        <p>This scans the original workflow and replaces your builder task. Check any sources you previously added before building.</p>
        <button className="plain" disabled={!ready} onClick={()=>{s.setTemplate(markdown);s.go("brief")}}>Open plan as a prompt ↗</button>
      </section>
      <section className="paper">
        <small>RELATED SKILLS</small>
        <h3>{matches?matches.total+" directory matches":"Explore skills"}</h3>
        <p>Check the source, license and scan before reuse. These listings haven’t been verified for your project.</p>
        {failed&&<p>Directory unavailable. Try again in the library.</p>}
        {matches?.rows.slice(0,4).map((b,i)=><div key={b.id} className="related">
          <Print index={index+i+3} topic={index}/>
          <div><b>{b.name}</b><small>{b.source}</small>
            {b.url&&<a href={b.url} target="_blank" rel="noreferrer">Source ↗</a>}
            <button disabled={!!s.busy} onClick={()=>{s.go("scan");s.run("Scanning "+b.name+"…",async()=>{
              s.addScan(await api<Scan>("scan",{key:b.id}))
            })}}>Scan →</button>
          </div>
        </div>)}
        <button className="chip" onClick={()=>directory(topic.query)}>Explore related skills →</button>
      </section>
    </div>
    <DocumentExport name={topic.id} data={plan} markdown={markdown} ready={ready}/>
  </>
}
