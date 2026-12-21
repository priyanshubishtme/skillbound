import { Header } from "../components/Identity";
import { Hero } from "../components/Hero";
import { Walkthrough } from "../components/Walkthrough";
import { StoryMotion } from "../components/StoryMotion";
import { Brief } from "../components/Brief";
import { Questions } from "../components/Questions";

export default function Home() {
  return <main id="home">
    <Header/>
    <Hero/>
    <Walkthrough/>
    <Brief/>
    <Questions/>
    <StoryMotion/>
  </main>;
}
