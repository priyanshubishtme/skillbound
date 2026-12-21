import { useState } from "react";
import { api, Props } from "./state";

export function Settings({s}:Props){
  return <div className="split">
    <aside><h2>Connections.</h2><p>Everything except AI assistance works without a personal key.</p></aside>
    <div className="paper">
      <h3>OpenAI</h3>
      <p>Optional. While connected, builds send your task and local workflow to OpenAI.
        AI rewrites, explanations and comparisons send their displayed content on request.
        Provider charges may apply. The key stays in memory until cleared or refreshed.</p>
      <label>Session key<input type="password" autoComplete="off" placeholder="Paste your API key"
        value={s.key} onChange={e=>s.setKey(e.target.value.trim())}/></label>
      <button className="chip" onClick={()=>s.setKey("")}>Clear key</button>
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
  const result=s.result;
  const task=s.answers.task || "Complete the skill’s primary task";
  const tests=[task+" Use a typical example and show the result.",
    task+" One required input is missing. Explain how you handle it.",
    task+" Check this constraint explicitly: "+(s.answers.rule||"Never invent missing information.")];
  const current=results[index] || {a:"",b:"",verdict:"",assisted:""};
  if(!result || result.report.score>=70) return <><h2>Test your skill.</h2>
    <button className="button" onClick={()=>s.go("build")}>Create a passing build first →</button></>;
  return <>
    <h2>Compare results.</h2>
    {tests.map((_,i)=><button key={i} className="chip" aria-pressed={index===i} onClick={()=>choose(i)}>Task {i+1}</button>)}
    <article className="paper">
      <h3>{tests[index]}</h3>
      <p>Run this prompt twice in separate chats. First without the skill, then with it installed. Paste the results below.</p>
      <div className="pair">
        {(["a","b"] as const).map(k=><label key={k}>{current.assisted?k.toUpperCase():k==="a"?"Without skill":"With skill"}
          <textarea rows={7} value={current[k]} onChange={e=>save({...results,[index]:{...current,[k]:e.target.value,verdict:"",assisted:""}})}/></label>)}
      </div>
      {result.report.score>=30 && <label><input type="checkbox" checked={accept} onChange={e=>confirm(e.target.checked)}/> Accept medium risk for testing</label>}
      {s.key && <button className="button" disabled={!!s.busy||(result.report.score>=30&&!accept)}
        onClick={()=>s.run("Running two answers and a blind comparison…",async()=>{
          const comparison=await api<Comparison>("model",{ticket:result.ticket,confirmed:accept,mode:"compare",text:tests[index]},s.key);
          save({...results,[index]:comparison});
        })}>Run model comparison</button>}
      <p>{current.verdict}</p>
      {current.assisted && <details><summary>Reveal which used the skill</summary>Answer {current.assisted}</details>}
      <h3>Review checklist</h3>
      <div key={index}>{["Completes the task","Respects "+(s.answers.rule||"all stated limits"),
        "Matches "+(s.answers.style||"the requested format")].map(check=>
          <label key={check}><input type="checkbox"/> {check}</label>)}</div>
    </article>
  </>;
}

const templates = [
  ["3D shelf hero","Web · CSS 3D","Show category-colored spines at 2200px perspective. Rotate the selected book 90° in 650ms. Use one animation loop and a standard cursor fallback."],
  ["Scroll story","Web · Storytelling","Map scroll progress to intro 0–25%, card fan 25–55%, horizontal title 55–80% and release 80–100%. Pin only the story."],
  ["Editorial studio","Web · Typography","Use a split wordmark, a cut-out subject and 1px rules. Keep a 12-column grid with 24px gutters. Reveal type over 400ms."],
  ["Cinematic hero","Web · Video","Use a full-width muted video, 45% dark overlay, 80px headline and accessible pause control. Supply a poster fallback."],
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
    "Suggested tokens: paper #ECE6C8, ink #0B0B0B, accent #D9B45B. Figtree 18px body, Bricolage Grotesque 800 titles. Use an 8px spacing scale.",
    "Content: confirm headlines and calls to action. Ask for missing facts. Avoid fabricated claims.",
    "Responsive: stack on phones below 768px. Disable pinning and replace motion with a static layout when reduced motion is requested.",
    "Acceptance: test 375px and 1440px, keyboard navigation, visible focus, AA contrast, loading, empty and failure states."
  ].join("\n\n");
  return <>
    <h2>Prompt library.</h2>
    <p>Original web design templates · CC0-1.0</p>
    <div className="templates">{templates.map(([name,tags],i)=>
      <button key={name} aria-pressed={index===i} onClick={()=>{choose(i);set("")}}><small>{tags}</small>{name}</button>)}</div>
    <div className="pair">
      <div className="paper" onChange={()=>set("")}>
        <label>What do you want to make?<textarea value={idea} onChange={e=>write(e.target.value)}/></label>
        <label>Who is it for?<input value={audience} onChange={e=>target(e.target.value)}/></label>
        <label>Context and references<textarea value={references} onChange={e=>reference(e.target.value)}/></label>
        {s.key && <button className="button" disabled={!!s.busy} onClick={()=>s.run("Rewriting…",async()=>{
          set((await api<{text:string}>("model",{ticket:"",mode:"rewrite",text:draft},s.key)).text);
        })}>Rewrite with OpenAI</button>}
      </div>
      <div><pre>{output||draft}</pre><a className="plain" download="design-prompt.txt"
        href={"data:text/plain;charset=utf-8,"+encodeURIComponent(output||draft)}>Save prompt ↓</a></div>
    </div>
  </>;
}
