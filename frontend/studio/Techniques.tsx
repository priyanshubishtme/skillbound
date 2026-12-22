import {useState} from "react";

const methods=[
  ["Context + goal","Brief → deliverable","Provide the result first, then list assumptions and remaining gaps.","Use the approved brand kit to design a sign-up page for first-time visitors."],
  ["Review loop","Draft → critique → revise","Draft once. Compare with acceptance criteria and correct the largest defect. Repeat up to the round limit. Stop early when criteria pass. Return the final answer and a short change log.","Refine a landing page until each section has one clear action."],
  ["Agent handoff","Researcher → maker → reviewer","Researcher: collect verified inputs and open questions. Maker: use those inputs to create the deliverable. Reviewer: check the deliverable against the goal and route blocking issues back once. Pass a compact packet of facts, artifacts and blockers between roles. If agents are unavailable, perform the roles sequentially and label the simulation.","Research travel options, create an itinerary and check the budget."],
  ["Prompt chain","Extract → transform → validate","Stage 1: extract only supplied facts. Stage 2: transform those facts into the requested output. Stage 3: validate against the input. Stop at any missing prerequisite and ask for it.","Extract decisions from a transcript and convert them into a verified action list."],
  ["Few-shot","Examples → new case","Infer format and tone from the examples. Apply the pattern to the new case. Do not carry example facts into the answer.","Turn support tickets into consistent, one-line issue summaries."],
  ["Parallel review","Independent checks → synthesis","Review independently for usability, factual accuracy and feasibility. Keep separate notes for each perspective. Merge duplicate findings. Rank remaining issues by impact and explain tradeoffs.","Compare two mobile checkout screens for a release decision."],
  ["Route by intent","Classify → choose → act","Classify the request as create, revise or evaluate. For create, produce a draft. For revise, preserve facts and describe changes. For evaluate, rank issues with evidence. If ambiguous, ask one question first.","Triage incoming requests for an editorial team."],
  ["Clarify first","Questions → confirmation → answer","Ask up to three questions about missing constraints. Wait for answers when a missing detail would change the outcome. State assumptions before proceeding.","Scope a web redesign with a limited budget and unknown audience."],
  ["Evidence check","Claim → source → verdict","Extract claims, match each to supplied evidence, and label each supported, contradicted or unknown. Cite source locations. Remove unsupported claims from the deliverable.","Check a product comparison against supplier specifications."],
  ["Tool loop","Plan → act → observe","Use only explicitly authorized tools. For each step specify its expected result, inspect the actual result and decide whether to continue. Stop at the round limit, on failure, or before any irreversible action. Report what was actually done.","Check a documentation site for broken links and group failures by page."],
  ["Source ledger","Claim → excerpt → confidence","Assign each source an ID. Match every conclusion to an exact source location. For conflicting evidence, show both excerpts and what would resolve the disagreement.","Check whether a product launch announcement matches the technical notes."],
  ["Decision matrix","Criteria → weights → sensitivity","Define mutually exclusive criteria, ask for missing weights, and score only documented evidence. Recalculate after changing the largest weight. State when the preferred option changes.","Select a website platform for a small editorial team."],
  ["Acceptance tests","Given → when → then","Write observable preconditions, user actions and expected results. Include one happy path, missing data, invalid input and keyboard-only navigation. Separate executed checks from proposed checks.","Check an accessible mobile checkout."],
  ["Example boundaries","Include → exclude → classify","Define inclusion and exclusion rules. Show one borderline case and explain the decision. Keep ambiguous inputs in a review queue.","Triage interview feedback into themes."],
  ["Revision brief","Preserve → improve → verify","List the facts and constraints that must stay fixed. Revise only the requested sections. Compare against the original and identify unresolved questions.","Rewrite help documentation without changing the product behavior."],
  ["Data audit","Inspect → reconcile → summarize","Profile field types and missing values, reconcile totals and report anomalies. Preserve the raw input. Give a reproducible check for every suggested correction.","Validate monthly sales before making a dashboard."]
] as const;
const layouts=["Brief","Markdown","JSON","XML"] as const;
type Layout=typeof layouts[number];
export function useTechnique(clear:()=>void){
  const [method,select]=useState(0);
  const [layout,format]=useState<Layout>("Brief");
  const [rounds,limit]=useState(3);
  const [examples,edit]=useState("");
  const [name,path,instructions,sample]=methods[method];
  const loop=method===1||method===9;
  function render(lines:string[]){
    const pairs=lines.map(line=>{
      const end=line.indexOf(":");
      return [line.slice(0,end),line.slice(end+1).trim()];
    });
    pairs.splice(3,0,["Technique",name],["Procedure",instructions]);
    if(loop)pairs.push(["Round limit",String(rounds)]);
    if(method===4)pairs.push(["Examples",examples||"[Provide at least two example inputs and their target outputs.]"]);
    if(layout==="JSON")return JSON.stringify(Object.fromEntries(pairs),null,2);
    return pairs.map(([label,value])=>{
      if(layout==="Markdown")return "## "+label+"\n"+value;
      if(layout==="XML"){
        const tag=label.toLowerCase().replaceAll(" ","_");
        return "<"+tag+">"+value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")+"</"+tag+">";
      }
      return label+": "+value;
    }).join("\n\n");
  }
  const controls=<section className="technique">
    <small>01　HOW SHOULD THE AGENT WORK?</small>
    <label>Choose a technique<select value={method} onChange={e=>{select(+e.target.value);clear()}}>
      {methods.map(([label],i)=><option key={label} value={i}>{i+1}. {label}</option>)}
    </select></label>
    <div className="methods">{methods.slice(0,3).map(([label,flow],i)=>
      <button key={label} aria-pressed={method===i} onClick={()=>{select(i);clear()}}>
        <b>{label}</b><small>{flow}</small>
      </button>)}</div>
    <div className="method-note" key={name}><b>{path}</b><p>{instructions}</p><i>Try it for “{sample}”</i></div>
    {loop&&<label>Maximum rounds · {rounds}<input type="range" min={1} max={5} value={rounds}
      onChange={e=>{limit(Number(e.target.value));clear()}}/></label>}
    {method===4&&<label>Example input and output pairs<textarea rows={4} value={examples}
      placeholder={"Input: Checkout freezes → Output: Bug | Checkout | Frozen screen\nInput: Add dark mode → Output: Request | Theme | Dark mode"}
      onChange={e=>{edit(e.target.value);clear()}}/></label>}
    <div className="toolbar"><b>Prompt layout</b>{layouts.map(l=>
      <button key={l} className="chip" aria-pressed={layout===l} onClick={()=>{format(l);clear()}}>{l}</button>)}</div>
    <small>02　CHOOSE A TASK TEMPLATE</small>
  </section>;
  return {controls,render,layout,name};
}
