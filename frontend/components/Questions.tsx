import { brand } from "../config/brand";

const questions = [
  ["What is an agent skill?",
    "A skill is a set of reusable instructions for a recurring task. For example, a meeting notes skill can tell your agent how to organize decisions, owners and deadlines."],
  ["What can I do here today?",
    "Write a prompt for one task, then copy it into your agent or save it as a text file. A skill packages instructions for reuse across tasks. Skill search, scanning and installation are planned for later releases."],
  ["Do I need an API key?",
    "No. The prompt editor runs in your browser. You can download it without signing in or connecting any accounts."],
  ["Where does my task go?",
    "Your text stays in the current page and the file you choose to download. Leaving or refreshing clears the form. Keep passwords and tokens out of your prompt."],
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
