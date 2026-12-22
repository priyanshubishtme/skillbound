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
      <p className="preview-login">Sign in for the tools below, or read the public guide first.</p>
      <div>
        <a href="/find"><b>Find a skill ↗</b>Get recommendations based on your task.</a>
        <a className="member-link" href="/library"><b>Library ↗</b>Browse saved skills or search online.</a>
        <a href="/scan"><b>Check a skill ↗</b>Inspect a link, file or folder.</a>
        <a href="/build"><b>Build a skill ↗</b>Start from scratch or combine sources.</a>
        <a href="/test"><b>Test a skill ↗</b>Compare answers and score each task.</a>
        <a href="/research"><b>Research gallery ↗</b>Explore illustrated topics and create a research plan.</a>
        <a href="/design"><b>Design brief ↗</b>Plan pages, arrange sections and export the brief.</a>
        <a href="/guide"><b>Skillbound guide ↗</b>See how ranking, safety checks and reuse work.</a>
        <a href="/brief"><b>Write a prompt ↗</b>Preview and copy one request.</a>
        <a href="/prompts"><b>Prompt library ↗</b>Explore examples and adapt one.</a>
      </div>
      <a className="report-feature" href="/reports">
        <svg width="58" height="58" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="24" cy="24" r="21"/><ellipse cx="24" cy="24" rx="10" ry="21"/>
          <path d="M3 24h42M7 12Q24 20 41 12M7 36Q24 28 41 36"/>
          <circle cx="33" cy="17" r="4" fill="#ffcf69"/>
        </svg>
        <span><b>Global phishing reports ↗</b>Explore five measures across 249 countries and territories. Compare locations or download the CSV.</span>
      </a>
    </section>
    <Questions/>
    <StoryMotion/>
  </main>;
}
