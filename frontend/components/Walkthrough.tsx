"use client";

import { useEffect, useRef, useState } from "react";
import "./walkthrough.css";

const steps = [
  {
    name: "Ask",
    text: "Define the job and the boundaries. A specific example gives your agent a useful starting point.",
    example: "Turn my meeting notes into tasks. Never invent a deadline.",
    drawing: "M15 19 Q32 14 77 17 Q85 19 84 32 L82 61 Q81 70 59 69 L38 85 L39 70 Q12 73 13 61 Z M32 34 L67 33 M32 48 L52 47",
  },
  {
    name: "Find",
    text: "Look for existing skills that match your task, agent and tools. Check where each one came from.",
    example: "Look for a notes skill that separates decisions from actions.",
    drawing: "M60 63 C20 91 -6 26 34 16 C78 4 85 50 60 63 M62 62 L86 83 L80 89 L56 68 M27 39 Q29 29 40 27",
  },
  {
    name: "Check",
    text: "Review permissions and scan findings before you reuse instructions. A clean scan cannot guarantee safety.",
    example: "Does this skill send my private notes to another service?",
    drawing: "M49 10 Q64 22 82 23 Q86 69 50 88 Q14 71 17 24 Q36 20 49 10 M32 47 L45 60 L68 35",
  },
  {
    name: "Build",
    text: "Keep compatible instructions, resolve contradictions and credit the sources. Scan the result again.",
    example: "List each action with its owner. Use “unknown” for missing dates.",
    drawing: "M49 28 Q34 15 9 20 L11 75 Q36 71 50 84 Q66 72 90 75 L91 20 Q65 15 49 28 L50 82 M20 38 L39 42 M21 50 L39 54 M61 41 L80 37 M61 52 L80 48",
  },
  {
    name: "Test",
    text: "Run the same task with and without your skill. Compare the results against your original requirements.",
    example: "Did it preserve every name and leave missing dates unknown?",
    drawing: "M33 17 L19 18 L17 88 L80 86 L81 18 L65 17 M34 10 L64 10 L65 24 L33 25 Z M29 40 L35 47 L45 35 M54 41 L70 40 M29 62 L35 69 L45 57 M54 63 L69 62",
  },
];

export function Walkthrough() {
  const [selected, select] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const motion=matchMedia("(prefers-reduced-motion: no-preference)");
    let last=-1;
    function update(){
      const el=track.current;
      if(!el||!motion.matches)return;
      const box=el.getBoundingClientRect();
      const distance=box.height-el.firstElementChild!.clientHeight;
      const pos=distance>60 ? -box.top/distance :
        (innerHeight*.55-box.top)/box.height;
      const index=Math.min(4,Math.max(0,Math.floor(pos*5)));
      if(index!==last){last=index;select(index)}
    }
    update();
    window.addEventListener("scroll",update,{passive:true});
    window.addEventListener("resize",update);
    return ()=>{window.removeEventListener("scroll",update);window.removeEventListener("resize",update)};
  },[]);
  const step = steps[selected];

  return <section id="how" className="story" aria-labelledby="how-title">
    <div className="ribbon" aria-hidden="true">
      <svg viewBox="0 0 1400 160">
        <path id="thread" d="M-30 93 C420 -115 790 275 1450 53" fill="none" stroke="var(--gold)" strokeWidth="54"/>
        <text dy="8" fontSize="23" fontWeight="700">
          <textPath href="#thread" textLength="1490">✦　 Review my code　 ✦　 Summarize a meeting　 ✦　 Design a landing page　 ✦　 Check my data　 ✦　 Plan a launch　 ✦　</textPath>
        </text>
      </svg>
    </div>
    <div className="story-track" ref={track}><div className="board">
      <h2 id="how-title">How it <span>works</span></h2>
      <p>Scroll or choose a step to follow one example.</p>
      <div className="steps" role="group" aria-label="Choose a step">
        {steps.map(({ name }, index) =>
          <div key={name} className="step">
            <button aria-pressed={index === selected} onClick={() => select(index)}>
              {name}
              <svg aria-hidden="true" viewBox="0 0 160 92">
                <path pathLength="1" d="M92 9C40 -6 -3 20 8 57S143 100 152 49C157 14 102 1 64 15"/>
              </svg>
            </button>
            {index < steps.length - 1 &&
              <svg className="connector" aria-hidden="true" viewBox="0 0 100 48">
                <path d="M4 37Q43 0 94 24M79 10L95 24L74 27"/>
              </svg>}
          </div>
        )}
      </div>
      <div className="explanation" key={selected} aria-live="polite" aria-atomic="true">
        <svg key={selected} viewBox="0 0 100 100" aria-hidden="true">
          <path d={step.drawing} pathLength="1"/>
        </svg>
        <div>
          <h3>{selected + 1}. {step.name} <a className="walk-open" href={"/"+["find","library","scan","build","test"][selected]}>Try this step ↗</a></h3>
          <p>{step.text}</p>
          <blockquote>{step.example}</blockquote>
        </div>
      </div>
    </div></div>
  </section>;
}
