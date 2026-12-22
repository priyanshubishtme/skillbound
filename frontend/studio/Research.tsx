import {useEffect,useRef,useState} from "react";
import {Gallery} from "./Gallery";
import {api,Book,Props,Scan} from "./state";
import {DocumentExport} from "./DocumentExport";
import {Print} from "./Print";

type Topic={id:string;title:string;question:string;workflow:string;deliverable:string;query:string};
type Catalog={topics:Topic[];skills:Book[];total:number};

export function Research({s}:Props){
  const [data,load]=useState<Catalog>();
  const [error,warn]=useState("");
  const [index,choose]=useState(0);
  const [edits,update]=useState<Record<string,string>>({});
  const [scopes,change]=useState<Record<string,string>>({});
  const [matches,results]=useState<{total:number;rows:Book[]}>();
  const [page,turn]=useState(0);
  const [github,onlyGithub]=useState(false);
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
  const sources=scopes[topic.id]||"";
  const checks="Cite sources for factual claims. Identify gaps, uncertainty and conflicting evidence. Never invent citations.";
  const plan={topic:topic.title,question,sources,method:topic.workflow,deliverable:topic.deliverable,checks};
  const markdown="# "+topic.title+"\n\n"+Object.entries(plan).slice(1).map(([k,v])=>
    "## "+k[0].toUpperCase()+k.slice(1)+"\n\n"+v).join("\n\n");
  const ready=!!question.trim();
  function directory(q:string){
    s.setQuery(q);s.setLogs([]);s.setDirectoryIntent({query:q,category:"Research"});s.go("library")
  }
  return <>
    <div className="tool-shortcuts">
      <small>{data.topics.length} PLANS</small>
      <button onClick={()=>ref.current?.scrollIntoView()}>Edit question ↓</button>
      <button onClick={()=>directory("")}>Browse {data.total} skills ↗</button>
      <button onClick={()=>ref.current?.nextElementSibling?.scrollIntoView()}>Export plan ↓</button>
    </div>
    <p>Choose a method, add your question and list the studies or links you trust. Export the plan for an agent to carry out. This tool does not retrieve or verify papers.</p>
    <Gallery title="Research collection" labels={data.topics.map(t=>t.title)} active={index}
      select={choose} open={()=>ref.current?.scrollIntoView({block:"start"})} offset={3}/>
    <div className="design-grid" ref={ref}>
      <section className="paper">
        <small>RESEARCH PLAN　/　{topic.title}</small>
        <label>Your question<textarea rows={3} value={question} maxLength={850}
          onChange={e=>update({...edits,[topic.id]:e.target.value})}/></label>
        <label>Sources and scope<textarea rows={3} maxLength={450} value={sources}
          placeholder="Add the date range, population and approved references." onChange={e=>change({...scopes,[topic.id]:e.target.value})}/></label>
        <div className="research-sources">
          <b>Find evidence for this question</b>
          <p>Open an external search, review the papers and paste the links you want to use above. Only the question is shared when you follow a link.</p>
          {ready&&<div className="toolbar">
            <a className="plain" href={"https://scholar.google.com/scholar?q="+encodeURIComponent(question)} target="_blank" rel="noreferrer">Google Scholar ↗</a>
            <a className="plain" href={"https://www.semanticscholar.org/search?q="+encodeURIComponent(question)} target="_blank" rel="noreferrer">Semantic Scholar ↗</a>
          </div>}
        </div>
        <p><b>Planned output</b> · {topic.deliverable}</p>
        <p>{topic.workflow}</p><details><summary>Quality checks</summary><p>{checks}</p></details>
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
        <div className="toolbar"><button className="chip" aria-pressed={!github} onClick={()=>onlyGithub(false)}>Topic matches</button>
          <button className="chip" aria-pressed={github} onClick={()=>onlyGithub(true)}>GitHub collection</button></div>
        <h3>{github?"Pinned research workflows":matches?matches.total+" directory matches":"Explore skills"}</h3>
        <p>{github?"These are curated GitHub workflows across topics.":"Searching the saved Research category for “"+topic.query+"”. Your question stays here."} Skills supply methods, not research evidence.</p>
        {github&&<div className="actions">
          <button className="chip" disabled={!page} onClick={()=>turn(page-1)}>← Previous</button>
          {page+1} / {Math.ceil(data.skills.length/4)}
          <button className="chip" disabled={(page+1)*4>=data.skills.length} onClick={()=>turn(page+1)}>Next →</button>
        </div>}
        {failed&&<p>Directory unavailable. Try again in the library.</p>}
        <div className="connections-scroll" data-lenis-prevent>
        {(github?data.skills.slice(page*4,page*4+4):matches?.rows.slice(0,4))?.map((b,i)=><div key={b.id} className="related">
          <Print index={index+i+3} topic={index}/>
          <div><b>{b.name}</b><small>{b.source}</small>
            {b.url&&<a href={b.url} target="_blank" rel="noreferrer">Source ↗</a>}
            <button disabled={!!s.busy} onClick={()=>{s.go("scan");s.run("Scanning "+b.name+"…",async()=>{
              s.addScan(await api<Scan>("scan",{key:b.id}))
            })}}>Scan →</button>
          </div>
        </div>)}
        </div>
        <button className="chip" onClick={()=>directory(topic.query)}>Explore related skills →</button>
      </section>
    </div>
    <DocumentExport name={topic.id} data={plan} markdown={markdown} ready={ready}/>
  </>
}
