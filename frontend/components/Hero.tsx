"use client";
import {useEffect,useState} from "react";
import {loadAppearance} from "./Appearance";
import { Arrow } from "./Identity";

function RoundLink() {
  return <a className="round" href="#how" aria-label="How it works ✦ How it works ✦">
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <path id="ring" d="M60 60m-49 0a49 49 0 1 1 98 0a49 49 0 1 1-98 0"/>
      </defs>
      <text fontSize="11.5" fontWeight="720" letterSpacing="1.8">
        <textPath href="#ring" textLength="306">HOW IT WORKS ✦ HOW IT WORKS ✦ </textPath>
      </text>
    </svg>
    <span><Arrow down/></span>
  </a>;
}

export function Hero() {
  const [copy,set]=useState<{headline?:string;intro?:string;preview?:boolean}>();
  useEffect(()=>{loadAppearance().then(data=>set(data??undefined)).catch(()=>{})},[]);
  return <section className="hero" aria-label="Introduction">
    <div className="headline">
      <h1>Find the right<br/>skill for your<br/>
        <span>AI agent.
          <svg viewBox="0 0 400 30" aria-hidden="true">
            <path d="M3 23 Q160 -8 397 12 Q392 17 386 19 Q190 10 8 29Z"/>
            <path d="M60 26 Q250 3 368 23Q197 16 60 29"/>
          </svg>
        </span>
      </h1>
      <RoundLink/>
    </div>

    <div className="portrait cut">
      <div>
        <img src="/agent-960.webp" srcSet="/agent-480.webp 480w, /agent-960.webp 960w" sizes="(max-width: 860px) 88vw, 34vw" alt="A robot fits a glowing code cartridge into an instruction manual" fetchPriority="high"/>
        <a href="#how" aria-label="Scroll to how it works">
          <span aria-hidden="true">✦<br/>✦</span>
          <Arrow down/>
        </a>
      </div>
    </div>

    <div className="desk cut">
      <div>
        <img src="/skills-960.webp" srcSet="/skills-480.webp 480w, /skills-960.webp 960w" sizes="(max-width: 860px) 88vw, 47vw" alt="Illustrated skill manuals for design, research, code and safety"/>
      </div>
    </div>

    <div className="intro">
      <span className="dots" aria-hidden="true">•••</span>
      <h2>{copy?.headline||"Start with a task."}</h2>
      <p>{copy?.intro||"Find skills for Claude Code, Cursor or Codex. Check the risks and build a skill you can install."}</p>
      {copy?.preview ? <a className="button" href="#how">Try the demo <Arrow down/></a>
        : <a className="button" href="/find">Find a skill <Arrow/></a>}
    </div>
  </section>;
}
