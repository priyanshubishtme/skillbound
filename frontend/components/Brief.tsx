"use client";

import { useRef, useState } from "react";
import type { Props } from "../studio/state";
import {saveDocument} from "../studio/DocumentExport";
import { Arrow } from "./Identity";
import "./brief.css";

const examples = [
  ["Review code", "Review my changes for bugs. List issues by severity and suggest a test for each fix.", "M9 6 3 12l6 6m6-12 6 6-6 6M14 3l-4 18"],
  ["Plan a page", "Sketch a landing page for my product. Include the headline, section order and a mobile layout.", "M3 4h18v16H3zM3 9h18M10 9v11"],
  ["Research decision","Compare the proposed options using only supplied evidence. Return a decision table, cite each source, identify uncertainties and recommend a next step.","M4 4h16v16H4zM4 10h16M10 4v16"],
  ["Write a brief","Turn the context into a one-page project brief. Identify the goal, audience, constraints and acceptance criteria. Ask for any missing deadline.","M6 4h12v16H6zM9 9h6M9 14h6"],
  ["Validate output","Check the deliverable against my requirements. Quote each mismatch, classify the impact and propose the smallest correction.","M4 12l5 5L20 5"],
  ["Summarize notes", "Turn my meeting notes into decisions and tasks. Include owners and due dates when available.", "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"],
];

function Progress({ items }: { items: boolean[] }) {
  const count = items.filter(Boolean).length;
  return <aside className="progress">
    <div className="meter">
      <svg viewBox="0 0 120 64" aria-hidden="true">
        <path d="M6 58a54 54 0 0 1 108 0" />
        <path d="M6 58a54 54 0 0 1 108 0" pathLength={items.length} strokeDasharray={count + " " + items.length}/>
      </svg>
      <strong>{count} / {items.length}</strong>
    </div>
    <p>Details added</p>
    <select aria-label="Edit prompt details" value="" onChange={e=>{
      const input=document.getElementById(e.target.value);
      const group=input?.closest("details");
      if(group)group.open=true;
      input?.focus({preventScroll:true});
      input?.scrollIntoView({block:"center"});
    }}>
      <option value="" disabled>Edit details…</option>
      {["Task","Agent","Ground rule","Audience","Context","Deliverable","Style","References","Checks","Length"].map((name,i)=>
        <option key={name} value={["task","agent-choice","rule"][i]||"detail-"+(i-3)}>{items[i]?"✓ ":""}{name}</option>)}
    </select>
  </aside>;
}

export function Brief({s}:Props) {
  const [full,enlarge]=useState(false);
  const [ownFormat,setOwnFormat]=useState(false);
  const [details,update]=useState<Record<string,string>>({});
  const modal=useRef<HTMLDialogElement>(null);
  const [custom,edit]=useState<string|null>(null);
  const fields = ["Audience","Context and source material","Deliverable","Tone and style","References","Quality checks","Length or deadline"];
  const [task, setTask] = useState("");
  const [agent, setAgent] = useState("");
  const [rule, setRule] = useState("");
  const [message, setMessage] = useState("");
  const ready = Boolean((task.trim() || s.template) && (custom===null||custom.trim()));
  const prompt = custom ?? [
    s.template,
    agent && "I’m using " + agent + ".",
    task.trim(),
    ...fields.filter(k=>details[k]?.trim()).map(k=>k+": "+details[k].trim()),
    rule.trim() && "Ground rule: " + rule.trim(),
    !s.template && "If anything is unclear, ask me before you start.",
  ].filter(Boolean).join("\n\n");

  function download() {
    const href = URL.createObjectURL(new Blob([prompt], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = "my-prompt.txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 30000);
    setMessage("Download requested.");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setMessage("Copied. Paste it into your agent’s chat.");
    } catch {
      setMessage("Select the preview text and copy it manually.");
    }
  }

  return <section id="brief" className="brief" aria-labelledby="brief-title">
    <div className="tool-shortcuts">
      <small id="brief-title">PROMPT EDITOR</small>
      <button aria-pressed={full} onClick={()=>{enlarge(!full);document.getElementById("brief")?.scrollIntoView()}}>{full?"← Return to editor":"Full width preview"}</button>
      <button disabled={!ready} onClick={copy}>Copy final text</button>
    </div>
    <p>Describe the result you need or <button className="plain" onClick={()=>s.go("prompts")}>choose a template</button>. Add only the details that matter.</p>
    <div className="workspace" data-full={full}>
      <Progress items={[ready, Boolean(agent), Boolean(rule.trim()),...fields.map(k=>Boolean(details[k]?.trim()))]}/>
      <div className="editor" onChange={() => {setMessage("");edit(null)}} onClick={e=>{if(e.target instanceof Element && e.target.closest("button"))edit(null)}}>
        {s.template && <div><b>Template loaded</b> <button className="chip" onClick={()=>s.setTemplate("")}>Remove ×</button></div>}
        <label htmlFor="task">What should your agent do?</label>
        <textarea id="task" required maxLength={6000} rows={5}
          value={task} onChange={event => setTask(event.target.value)}
          placeholder="What should the agent deliver, and who will use it?"/>
        <div className="examples">
          {examples.map(([name, value, drawing]) =>
            <button key={name} aria-pressed={task === value}
              onClick={() => { setTask(value); setMessage(""); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={drawing}/></svg>
              {name}
            </button>)}
        </div>
        <fieldset>
          <legend>Which agent? <small>Optional</small></legend>
          {["Claude Code", "Cursor", "Codex"].map(name =>
            <button key={name} id={name==="Claude Code"?"agent-choice":undefined} aria-pressed={agent === name}
              onClick={() => { setAgent(agent === name ? "" : name); setMessage(""); }}>
              {name}
            </button>)}
        </fieldset>
        <div className="pair">
        {fields.slice(0,2).map(k=><label key={k}>{k}
          <input id={"detail-"+fields.indexOf(k)} value={details[k]||""} maxLength={900} onChange={e=>update({...details,[k]:e.target.value})}
            placeholder={k==="Audience"?"Who is this for?":"What should the agent know?"}/></label>)}
        </div>
        <label>Deliverable<select id="detail-2" value={ownFormat?"custom":details.Deliverable||""} onChange={e=>{
          const other=e.target.value==="custom";
          setOwnFormat(other);
          update({...details,Deliverable:other?"":e.target.value})
        }}>
          <option value="">Choose a format</option>
          {["Markdown report","Working code with tests","Step-by-step guide","Comparison table","Creative brief","JSON","CSV with column headers","Slide outline with speaker notes","Checklist with owners and deadlines"].map(x=><option key={x}>{x}</option>)}
          <option value="custom">Describe my own format…</option>
        </select></label>
        {ownFormat&&<label>Custom format<input maxLength={900} placeholder="One-page PDF with a summary and two charts" value={details.Deliverable} onChange={e=>update({...details,Deliverable:e.target.value})}/></label>}
        <details><summary>Style, references and checks</summary>
          {fields.slice(3).map(k=><label key={k}>{k}
          <textarea id={"detail-"+fields.indexOf(k)} maxLength={900} value={details[k]||""} onChange={e=>update({...details,[k]:e.target.value})}/></label>)}
        </details>
        <label htmlFor="rule">Ground rule <small>Optional</small></label>
        <input id="rule" maxLength={200} value={rule} onChange={event => setRule(event.target.value)}
          placeholder="For example, ask before editing files."/>
      </div>
      <div className="preview">
        <h3>Live preview</h3>{full&&<button className="chip" onClick={()=>enlarge(false)}>Edit inputs</button>}
        <p>{ready ? prompt : "Choose an example or type a task to see your instructions here."}</p>
        <small>{ready?prompt.trim().split(/\s+/).length:0} words</small>
        <button className="save" disabled={!task.trim()&&!s.template} onClick={()=>modal.current?.showModal()}>Edit full preview ↗</button>
        {custom!==null && <small>Changing a field resets manual edits.</small>}
        <button className="button" disabled={!ready} onClick={copy}>Copy prompt <Arrow/></button>
        <div className="prompt-files">
        <button className="save" disabled={!ready} onClick={download}>Download .txt <Arrow down/></button>
        <button className="save" disabled={!ready} onClick={()=>saveDocument("my-prompt.md",prompt,"text/markdown")}>Download .md ↓</button>
        <button className="save" disabled={!ready} onClick={()=>{
          let data;
          try{data=JSON.parse(prompt)}catch{data={prompt}}
          saveDocument("my-prompt.json",JSON.stringify(data,null,2),"application/json")
        }}>Download .json ↓</button></div>
        <button className="save" disabled={!ready} onClick={()=>{
          if(prompt.length>12000)return setMessage("Shorten the prompt to 12,000 characters for Design brief.");
          if(s.principles&&s.principles!==prompt&&!confirm("Replace the design instructions with this prompt?"))return;
          s.describe(prompt);s.go("design")
        }}>Create agent.md from prompt →</button>
        <div role="status">{message}</div>
      </div>
    </div>
    <dialog ref={modal} className="review-modal paper">
      <label>Final prompt<textarea autoFocus rows={12} value={prompt} onChange={e=>{edit(e.target.value);setMessage("")}}/></label>
      <div className="toolbar">
        <button className="button" disabled={!ready} onClick={copy}>Copy edited prompt</button>
        <button className="chip" onClick={()=>edit(null)}>Restore fields</button>
        <button className="plain" onClick={()=>modal.current?.close()}>Done</button>
      </div>{message}
    </dialog>
  </section>;
}
