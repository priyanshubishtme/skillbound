import { FlightMap } from "./FlightMap";
import { useState, useEffect } from "react";
import { api, Props } from "./state";

export function Settings({s}:Props){
  const [owner,mode]=useState(false);
  useEffect(()=>{api<{owner:boolean}>("session").then(data=>mode(data.owner)).catch(()=>{})},[]);
  const [draft,type]=useState("");
  const [show,reveal]=useState(false);
  return <div className="split">
    <aside className="dark"><small>SESSION</small><h2>Connections</h2>
      <p>{s.key?"OpenAI enabled for this tab":"Key-free mode"}</p>
      <p>Local search, scans and downloads work without a personal key.</p>
      <button className="plain" onClick={()=>s.go("prompts")}>Try a template →</button>
      <p>{owner?"Signed in as owner · One-hour session":"Local preview · No login required"}</p>
      {owner ? <form method="post" action="/logout"><button className="button">Sign out</button></form> :
        <button className="button" onClick={()=>{s.setKey("");location.replace("/")}}>End local session</button>}
    </aside>
    <div className="paper">
      <h3>OpenAI</h3>
      <p>Optional. While connected, builds send your task and local workflow to OpenAI.
        AI rewrites, explanations and comparisons send their displayed content on request.
        Provider charges may apply. Up to five AI requests per minute. The key stays in this tab’s memory for up to 15 minutes. Clear it sooner with Clear key or by refreshing.</p>
      <label>Session key<input type={show?"text":"password"} autoComplete="off" placeholder="Paste your API key"
        value={draft} onChange={e=>type(e.target.value.trim())}/></label>
      <div className="toolbar">
        <button className="chip" onClick={()=>reveal(!show)}>{show?"Hide":"Show"}</button>
        <button className="button" disabled={draft.length<12||/\s/.test(draft)} onClick={()=>{s.setKey(draft);type("");reveal(false)}}>Use for this session</button>
        <button className="plain" disabled={!s.key&&!draft} onClick={()=>{s.setKey("");type("");reveal(false)}}>Clear key</button>
      </div>
      <p>Saving a key does not test or charge it. Refresh this tab to clear the entire workspace.</p>
      <h3>Public search</h3>
      <p>GitHub and Vercel tokens are configured on the server only. Never put them in your task or prompt.</p>
    </div>
  </div>;
}

type Comparison={a:string;b:string;verdict:string;assisted:string};

export function Testing({s}:Props){
  const [index,choose]=useState(0);
  const [results,save]=useState<Record<number,Comparison>>({});
  const [accept,confirm]=useState(false);
  const [ticks,mark]=useState<Record<string,string>>({});
  const result=s.result;
  const task=result?.task || "Complete the skill’s primary task";
  const tests=[task+" Use a typical example and show the result.",
    task+" One required input is missing. Explain how you handle it.",
    task+" Check this constraint explicitly: "+(result?.rule||"Never invent missing information.")];
  function resetScores(){mark(old=>({...old,[index+"-0"]:"",[index+"-1"]:"",[index+"-2"]:""}))}
  const current=results[index] || {a:"",b:"",verdict:"",assisted:""};
  const criteria=["Completes the task","Respects "+(result?.rule||"all stated limits"),
    "Matches "+(result?.style||"the requested format")];
  const outcomes=tests.map((_,i)=>{
    const grades=criteria.map((_,n)=>ticks[i+"-"+n]);
    if(!grades.every(Boolean)) return results[i]?.a && results[i]?.b ? "Ready to score" : "Pending";
    const score=(side:string)=>grades.filter(x=>x===side||x==="both").length;
    return score("a")===score("b")?"Tie":score("a")>score("b")?"Baseline wins":"Skill wins";
  });
  const completed=outcomes.map(value=>value.endsWith("wins")||value==="Tie");
  const matrix=<>
    <FlightMap stage={index} select={choose} completed={completed} outcomes={outcomes}
      caption={completed.filter(Boolean).length+" of 3 scored. Choose a stop to switch scenario."}/>
    <div className="matrix">
    <table><caption>Test matrix</caption><thead><tr><th>Scenario</th><th>Baseline</th><th>With skill</th><th>Winner</th></tr></thead>
    <tbody>{["Typical task","Missing input","Boundary"].map((name,i)=>{
      const scores=criteria.map((_,n)=>ticks[i+"-"+n]);
      const complete=scores.every(Boolean);
      const points=(side:string)=>scores.filter(x=>x===side||x==="both").length;
      const a=points("a"), b=points("b");
      return <tr key={name}><th><button className="plain" onClick={()=>choose(i)}>{name}</button></th>
        <td>{complete?a+"/3":"—"}</td><td>{complete?b+"/3":"—"}</td>
        <td>{complete?(a===b?"Tie":a>b?"Baseline":"Skill"):"Pending"}</td></tr>
    })}</tbody></table>
    <p>Run each scenario twice, once without the skill and once with it. Each criterion you mark as met earns that answer one point.</p>
  </div></>;
  if(!result || result.report.score>=70) return <><h2>Test your skill.</h2>{matrix}
    <div className="pair"><article className="paper"><h3>1. Prepare a skill</h3><p>Build a folder and review the scan. Return here with that result in this tab.</p>
    <button className="button" onClick={()=>s.go("build")}>Open builder →</button></article>
    <aside className="dark"><h3>2. Compare three tasks</h3><p>Try a typical request, missing inputs and an important boundary. Compare answers with and without the skill, then review the differences.</p></aside></div></>;
  return <>
    <h2>Compare results.</h2>{matrix}
    {tests.map((_,i)=><button key={i} className="chip" aria-pressed={index===i} onClick={()=>choose(i)}>Task {i+1}</button>)}
    <article className="paper">
      <h3>{tests[index]}</h3>
      <p>Run this prompt twice in separate chats. First without the skill, then with it installed. Paste the results below.</p>
      <div className="pair">
        {(["a","b"] as const).map(k=><label key={k}>{current.assisted?k.toUpperCase():k==="a"?"Without skill":"With skill"}
          <textarea rows={7} value={current[k]} onChange={e=>{resetScores();save({...results,[index]:{...current,[k]:e.target.value,verdict:"",assisted:""}})}}/></label>)}
      </div>
      {result.report.score>=30 && <label><input type="checkbox" checked={accept} onChange={e=>confirm(e.target.checked)}/> Accept medium risk for testing</label>}
      {s.key && <button className="button" disabled={!!s.busy||(result.report.score>=30&&!accept)}
        onClick={()=>s.run("Running two answers and a blind comparison…",async()=>{
          const comparison=await api<Comparison>("model",{ticket:result.ticket,confirmed:accept,mode:"compare",text:tests[index]},s.key);
          resetScores();save({...results,[index]:comparison});
        })}>Run model comparison</button>}
      <p>{current.verdict}</p>
      {current.assisted && <details><summary>Reveal which used the skill</summary>Answer {current.assisted}</details>}
      <h3>Review checklist</h3>
      {current.assisted && <p>For scoring, answer {current.assisted} used the skill.</p>}
      {criteria.map((check,n)=><label key={n}>{check}
        <select disabled={!current.a.trim()||!current.b.trim()} value={ticks[index+"-"+n]||""}
          onChange={e=>mark({...ticks,[index+"-"+n]:e.target.value})}>
          <option value="">Which answer meets this?</option>
          <option value="both">Both</option><option value="a">Without skill only</option>
          <option value="b">With skill only</option><option value="none">Neither</option>
        </select></label>)}
    {completed[index] && <div role="status" className="score-result">{outcomes[index]} · {completed.filter(Boolean).length} of 3 scenarios scored. <button className="plain" onClick={()=>document.querySelector("[data-page=test] .flight")?.scrollIntoView({block:"center"})}>View route ↑</button></div>}
    </article>
  </>;
}

const samples=[
  "Create a virtual science library for students. Turn a book to reveal an experiment and materials list. Include a searchable list.",
  "Tell the story of a coffee bean from farm to cup. Show harvest, roasting, brewing and tasting as four illustrated scenes.",
  "Design a portfolio for a furniture maker. Lead with the studio name, then show three projects with dimensions and materials.",
  "Build a travel journal about mountain railways. Open with a silent train crossing a bridge and a link to the route map.",
  "Compare three product proposals. Map evidence to each claim, then list gaps and recommend a next step.",
  "Review my React checkout form. Explain validation errors, suggest the smallest change and include regression tests.",
  "Turn interview notes into a summary. Preserve direct quotes and flag uncertain statements."
];
const templates = [
  ["3D shelf hero","Web · CSS 3D","Show category-colored spines at 2200px perspective. Rotate the selected book 90° in 650ms. Use one animation loop and a standard cursor fallback."],
  ["Scroll story","Web · Storytelling","Map scroll progress to intro 0–25%, card fan 25–55%, horizontal title 55–80% and release 80–100%. Pin only the story."],
  ["Editorial studio","Web · Typography","Use a split wordmark, a cut-out subject and 1px rules. Keep a 12-column grid with 24px gutters. Reveal type over 400ms."],
  ["Cinematic hero","Web · Video","Use a full-width muted video, 45% dark overlay, 80px headline and accessible pause control. Supply a poster fallback."],
  ["Evidence review","Research · Sources","Create a claim, source and confidence table. Distinguish evidence from inference."],
  ["Code review","Code · Tests","Prioritize reproducible bugs. Include path, impact, fix and regression test."],
  ["Interview digest","Writing · Summary","Group themes and outliers. Separate quotes from interpretation. Preserve uncertainty."],
];

export function Prompts({s}:Props){
  const [index,choose]=useState(0);
  const [idea,write]=useState("");
  const [audience,target]=useState("");
  const [references,reference]=useState("");
  const [output,set]=useState("");
  const draft=[
    "Goal: "+(idea||"[What should visitors accomplish?]"),
    "Audience: "+(audience||"[Who will use it?]"),
    "Context and references: "+(references||"[Supply approved content and asset URLs.]"),
    "Layout and motion: "+templates[index][2],
    ...(index<4?["Suggested tokens: paper #ECE6C8, ink #0B0B0B, accent #D9B45B. Figtree 18px body, Bricolage Grotesque 800 titles. Use an 8px spacing scale.",
    "Content: confirm headlines and calls to action. Ask for missing facts. Avoid fabricated claims.",
    "Responsive: stack on phones below 768px. Disable pinning and replace motion with a static layout when reduced motion is requested.",
    "Acceptance: test 375px and 1440px, keyboard navigation, visible focus, AA contrast, loading, empty and failure states."]:["Acceptance: flag missing information, check every claim and respect source permissions."])
  ].join("\n\n");
  return <>
    <h2>Prompt library.</h2>
    <p>Reusable starting points with worked examples. Open one in the editor to customize and copy it.</p>
    <div className="templates">{templates.map(([name,tags],i)=>
      <button key={name} aria-pressed={index===i} onClick={()=>{choose(i);set("")}}><small>{tags}</small>{name}</button>)}</div>
    <div className="sample">
      <small>EXAMPLE · {templates[index][0]}</small>
      <p>{samples[index]}</p>
      <button className="chip" onClick={()=>{write(samples[index]);set("")}}>Use example</button>
    </div>
    <div className="pair">
      <div className="paper" onChange={()=>set("")}>
        <label>What do you want to make?<textarea value={idea} onChange={e=>write(e.target.value)}/></label>
        <label>Who is it for?<input value={audience} onChange={e=>target(e.target.value)}/></label>
        <label>Context and references<textarea value={references} onChange={e=>reference(e.target.value)}/></label>
        {s.key && <button className="button" disabled={!!s.busy} onClick={()=>s.run("Rewriting…",async()=>{
          set((await api<{text:string}>("model",{ticket:"",mode:"rewrite",text:draft},s.key)).text);
        })}>Rewrite with OpenAI</button>}
      </div>
      <div><h3>Template preview</h3><pre>{output||draft}</pre>
        <button className="button" onClick={()=>{s.setTemplate(output||draft);s.go("brief")}}>Open in prompt editor →</button><a className="plain" download="design-prompt.txt"
        href={"data:text/plain;charset=utf-8,"+encodeURIComponent(output||draft)}>Save prompt ↓</a></div>
    </div>
  </>;
}
