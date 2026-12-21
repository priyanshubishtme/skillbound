import "../components/brief.css";
import { Header } from "../components/Identity";
import { Hero } from "../components/Hero";
import { Walkthrough } from "../components/Walkthrough";
import { StoryMotion } from "../components/StoryMotion";
import { Questions } from "../components/Questions";

export default function Home() {
  return <main id="home">
    <Header/>
    <Hero/>
    <Walkthrough/>
    <section className="launch">
      <h2>Choose your next step.</h2>
      <div>
        <a href="/find"><b>Find a skill ↗</b>Match a workflow to your task.</a>
        <a href="/library"><b>Library ↗</b>Browse the index and search online.</a>
        <a href="/scan"><b>Check a skill ↗</b>Inspect a link, file or folder.</a>
        <a href="/build"><b>Build a skill ↗</b>Start from scratch or combine sources.</a>
        <a href="/test"><b>Test a skill ↗</b>Compare answers and score each task.</a>
        <a href="/research"><b>Research gallery ↗</b>Explore illustrated topics and create a research plan.</a>
        <a href="/design"><b>Design brief ↗</b>Turn your UI principles and copy into JSON or Markdown.</a>
        <a href="/guide"><b>Skillbound guide ↗</b>See how ranking, safety checks and reuse work.</a>
        <a href="/brief"><b>Write a prompt ↗</b>Preview and copy one request.</a>
        <a href="/prompts"><b>Prompt library ↗</b>Explore examples and adapt one.</a>
      </div>
    </section>
    <Questions/>
    <StoryMotion/>
  </main>;
}
