"use client";

import { useState } from "react";
import { Arrow } from "./Identity";
import "./brief.css";

const agents = ["Claude Code", "Cursor", "Codex", "Other", "Not sure"];

export function Brief() {
  const [task, setTask] = useState("");
  const [agent, setAgent] = useState("Not sure");
  const [message, setMessage] = useState("");

  function download() {
    if (!task.trim()) return;
    const content = [
      "Skill brief",
      "",
      "Agent: " + agent,
      "Task: " + task.trim(),
      "",
      "Before building",
      "• Which inputs can the agent use?",
      "• What must it never do?",
      "• What would a successful result look like?",
    ].join("\n");
    const file = new Blob([content], { type: "text/plain;charset=utf-8" });
    const href = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = href;
    link.download = "skill-brief.txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 30000);
    setMessage("Download requested. You can edit the brief and download it again.");
  }

  return <section id="brief" className="brief" aria-labelledby="brief-title">
    <div>
      <h2 id="brief-title">Draft your <br/>skill brief.</h2>
      <p>Start with one task you often repeat. Include an example of what a good result looks like.</p>
      <p>This first step gives you a text file to keep. Your answers stay in this tab until you leave.</p>
    </div>
    <form onSubmit={event => { event.preventDefault(); download(); }}
      onChange={() => setMessage("")}>
      <label htmlFor="task">What should your agent do?</label>
      <textarea id="task" required maxLength={600} rows={4}
        value={task} onChange={event => setTask(event.target.value)}
        placeholder="Turn my meeting notes into an action list with owners and due dates."/>
      <small>{task.length} / 600</small>
      <fieldset>
        <legend>Which agent do you use?</legend>
        {agents.map(name =>
          <label key={name}>
            <input className="sr-only" type="radio" name="agent" value={name}
              checked={agent === name} onChange={() => setAgent(name)}/>
            {name}
          </label>
        )}
      </fieldset>
      <button className="button" disabled={!task.trim()}>Download brief <Arrow down/></button>
      <div role="status">{message}</div>
    </form>
  </section>;
}

