import { brand } from "../config/brand";

const questions = [
  ["What is an agent skill?",
    "A skill is a set of reusable instructions for a recurring task. For example, a meeting notes skill can tell your agent how to organize decisions, owners and deadlines."],
  ["When should I use a prompt instead of a skill?",
    "Use a prompt for a single request, like drafting one meeting summary. If you need the same format after every meeting, save the instructions as a skill."],
  ["Do I need an API key?",
    "No. Skill scanning and template building work without a model key. Connecting an AI provider is optional."],
  ["How do accounts work?",
    "On the hosted site, owners and invited members use the same sign-in page. New members need an invitation code while registration is open. Open Account to save your shortlist or sign out. The local version also supports guests."],
  ["Where does my task go?",
    "The editor runs in your tab. Builds and uploads go to the Skillbound server. Search terms go to external sources only on public search. Model features send content to OpenAI when connected. Refreshing clears the workspace. Never enter secrets in a task."],
];

export function Questions() {
  return <>
    <section className="faq" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">Questions?</h2>
      <div>
        {questions.map(([title, answer]) =>
          <details key={title}>
            <summary>{title}</summary>
            <p>{answer}</p>
          </details>
        )}
      </div>
    </section>
    <footer className="endpaper">
      <div className="footer-grid">
        <section>
          <img src="/atlas.webp" alt="" loading="lazy"/>
          <h2>What will you teach your agent?</h2>
          <a href="/find">Find a skill ↗</a>
        </section>
        <section><b>Tools</b>
          <a href="/library">Skill library</a><a href="/scan">Safety check</a>
          <a href="/build">Build a skill</a><a href="/test">Compare results</a>
        </section>
        <section><b>Resources</b><a href="/guide">Skillbound guide</a>
          <a href="/prompts">Prompt templates</a><a href="/brief">Write a prompt</a>
          <a href="/research">Research gallery</a><a href="/design">Design brief</a>
          <a href="/reports">Phishing reports</a>
          <a href="/settings">Settings</a><a href={brand.repository}>GitHub ↗</a>
        </section>
      </div>
      <strong>{brand.name}</strong>
      <div className="colophon"><span>✦　Agent skills & prompts</span><a href="#home">Back to top ↑</a></div>
    </footer>
  </>;
}
