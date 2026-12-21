import { Logo } from "../../components/Identity";
import { Brief } from "../../components/Brief";

export default function BriefPage() {
  return <main>
    <div className="standalone">
      <Logo/>
      <a href="/#how">How it works</a>
    </div>
    <Brief/>
  </main>;
}
