import { brand } from "../config/brand";

const questions = [
  ["What is an agent skill?",
    "A skill is a set of reusable instructions for a recurring task. For example, a meeting notes skill can tell your agent how to organize decisions, owners and deadlines."],
  ["What can I do here today?",
    "Answer a few questions, choose a skill, review its scan and download a tailored folder. The prompt editor below the workspace also lets you create one-off instructions."],
  ["Do I need an API key?",
    "No. The scanner and template builder run locally. You can download it without signing in or connecting any accounts."],
  ["Where does my task go?",
    "The editor runs in your tab. Builds and uploads go to the local Python service. Search terms go to external sources only on public search. Model features send content to OpenAI when connected. Refreshing clears the workspace. Never enter secrets in a task."],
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
    <footer>
      <div>
        <a href="#home">Back to top ↑</a>
        <a href="/brief">Open prompt editor</a>
        <a href={brand.repository}>GitHub ↗</a>
      </div>
      <strong>{brand.name}</strong>
    </footer>
  </>;
}
