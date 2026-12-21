"use client";

import { useState } from "react";
import { Arrow } from "./Identity";
import "./brief.css";

const examples = [
  ["Review code", "Review my changes for bugs. List issues by severity and suggest a test for each fix.", "M9 6 3 12l6 6m6-12 6 6-6 6M14 3l-4 18"],
  ["Plan a page", "Sketch a landing page for my product. Include the headline, section order and a mobile layout.", "M3 4h18v16H3zM3 9h18M10 9v11"],
  ["Summarize notes", "Turn my meeting notes into decisions and tasks. Include owners and due dates when available.", "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"],
];

function Progress({ items }: { items: boolean[] }) {
  const count = items.filter(Boolean).length;
  return <aside className="progress">
    <div className="meter">
      <svg viewBox="0 0 120 64" aria-hidden="true">
        <path d="M6 58a54 54 0 0 1 108 0" />
        <path d="M6 58a54 54 0 0 1 108 0" pathLength="3" strokeDasharray={count + " 3"}/>
      </svg>
      <strong>{count} / 3</strong>
    </div>
    <p>Details added</p>
    <ol>
      {["Task", "Agent", "Ground rule"].map((name, i) =>
        <li key={name} className={items[i] ? "done" : ""}>
          <span>{items[i] ? "✓" : i + 1}</span>{name}
        </li>)}
    </ol>
  </aside>;
}

export function Brief() {
  const [task, setTask] = useState("");
  const [agent, setAgent] = useState("");
  const [rule, setRule] = useState("");
  const [message, setMessage] = useState("");
  const ready = Boolean(task.trim());
  const prompt = [
    agent && "I’m using " + agent + ".",
    task.trim(),
    rule.trim() && "Ground rule: " + rule.trim(),
    "If anything is unclear, ask me before you start.",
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
    <h2 id="brief-title">Write a prompt.</h2>
    <p>Describe a task, then copy the instructions into your AI agent’s chat. This won’t install a skill.</p>
    <div className="workspace">
      <Progress items={[ready, Boolean(agent), Boolean(rule.trim())]}/>
      <div className="editor" onChange={() => setMessage("")}>
        <label htmlFor="task">What should your agent do?</label>
        <div className="examples">
          {examples.map(([name, value, drawing]) =>
            <button key={name} aria-pressed={task === value}
              onClick={() => { setTask(value); setMessage(""); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={drawing}/></svg>
              {name}
            </button>)}
        </div>
        <textarea id="task" required maxLength={600} rows={3}
          value={task} onChange={event => setTask(event.target.value)}
          placeholder="Choose an example above or write your own task…"/>
        <fieldset>
          <legend>Which agent? <small>Optional</small></legend>
          {["Claude Code", "Cursor", "Codex"].map(name =>
            <button key={name} aria-pressed={agent === name}
              onClick={() => { setAgent(agent === name ? "" : name); setMessage(""); }}>
              {name}
            </button>)}
        </fieldset>
        <label htmlFor="rule">Ground rule <small>Optional</small></label>
        <input id="rule" maxLength={200} value={rule} onChange={event => setRule(event.target.value)}
          placeholder="For example, ask before editing files."/>
      </div>
      <div className="preview">
        <h3>Your prompt</h3>
        <p>{ready ? prompt : "Choose an example or type a task to see your instructions here."}</p>
        <button className="button" disabled={!ready} onClick={copy}>Copy prompt <Arrow/></button>
        <button className="save" disabled={!ready} onClick={download}>Download .txt <Arrow down/></button>
        <div role="status">{message}</div>
      </div>
    </div>
  </section>;
}
