import { Arrow } from "./Identity";

function RoundLink() {
  return <a className="round" href="#how" aria-label="How it works">
    <svg viewBox="0 0 120 120" aria-hidden="true">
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
        <img src="/librarian.webp" alt="A librarian in a yellow hoodie finds a glowing book" fetchPriority="high"/>
        <a href="#how" aria-label="Scroll to how it works">
          <span aria-hidden="true">✦<br/>✦</span>
          <Arrow down/>
        </a>
      </div>
    </div>

    <div className="desk cut">
      <div>
        <img src="/cat.webp" alt="A black cat asleep among the books on a sunlit desk"/>
      </div>
    </div>

    <div className="intro">
      <span className="dots" aria-hidden="true">•••</span>
      <h2>Start with a task.</h2>
      <p>Describe what you want Claude Code, Cursor or Codex to do. Turn it into a reusable skill brief.</p>
      <a className="button" href="#brief">Start building <Arrow/></a>
    </div>
  </section>;
}
