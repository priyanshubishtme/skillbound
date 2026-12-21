import { brand } from "../config/brand";

const questions = [
  ["What is an agent skill?",
    "A skill is a set of reusable instructions for a recurring task. For example, a meeting notes skill can tell your agent how to organize decisions, owners and deadlines."],
  ["What can I do here today?",
    "Explore the five steps and download a text brief. The brief is a starting point, not an installable skill. Search, scanning, skill creation and testing are planned for later releases."],
  ["Do I need an API key?",
    "No. The brief runs in your browser. You can download it without signing in or connecting any accounts."],
  ["Where does my task go?",
    "Your text stays in the current page and the file you choose to download. Leaving or refreshing clears the form. Keep passwords and tokens out of your brief."],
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
        <a href="/brief">Open brief editor</a>
        <a href={brand.repository}>GitHub ↗</a>
      </div>
      <strong>{brand.name}</strong>
    </footer>
  </>;
}
