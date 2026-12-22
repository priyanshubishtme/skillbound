import {useState} from "react";
import {saveDocument} from "./DocumentExport";
import {Props} from "./state";
import "./design.css";

const quoted=(s:string)=>s.split("\n").map(line=>"> "+line).join("\n");

export function Design({s}:Props){
  const {principles,describe}=s;
  const [skill,toggle]=useState(false);
  const requirements=principles.trim();
  const instruction=[
    "# Design implementation instructions",
    "## Project request",quoted(requirements),

    "## Implementation",
    "- Review the existing pages, components and tokens before editing. Keep conventions that fit the request.",
    "- Preserve supplied copy and links. Flag missing assets and facts instead of filling them in.",
    "- Define typography, spacing, colors and interactive states as reusable styles. Follow the supplied design rules first.",
    /form|login|sign[ -]?up|contact/i.test(requirements)&&"- Label each field. Keep entered values after errors and announce success or failure.",
    /shop|product|checkout|cart/i.test(requirements)&&"- Cover unavailable products, empty basket, item changes and checkout confirmation. Only show verified prices.",
    /dashboard|chart|table|report/i.test(requirements)&&"- Give charts text summaries and tables header cells. Handle loading, empty data and service errors.",
    /motion|animat|scroll/i.test(requirements)&&"- Keep scrolling usable without animation and provide a reduced-motion path.",
    /nav|route|page/i.test(requirements)&&"- Connect the page routes. Mark the current location and verify back navigation.",

    "## Acceptance checks",
    "- Use a clear primary action, visible focus, consistent spacing and a responsive reading order.",
    "- Verify layout at 320, 768 and 1440 px. Check keyboard order, contrast, wrapping and every action.",
    "- Report the pages changed, checks performed and anything that still needs content or approval."
  ].filter(Boolean).join("\n\n")+"\n";
  const filename=skill?"SKILL.md":"agent.md";
  const text=skill?"---\nname: implement-design\ndescription: Implement the supplied website design when asked to build or revise its interface.\n---\n\n"+instruction:instruction;
  return <div className="agent-plan">
    <section className="paper">
      <label>Design request<textarea rows={9} value={principles} maxLength={12000}
        placeholder="Design a mobile-first shop for handmade ceramics. Use ivory backgrounds, large photos and a simple checkout."
        onChange={e=>describe(e.target.value)}/></label>
      <button className="plain" disabled={!!requirements} onClick={()=>describe("Build a mobile-first ceramics shop with a product gallery, cart and checkout. Keep the layout quiet and the purchase action easy to find.")}>Try an example ↗</button>
      <p>Describe the audience, the main action and any visual rules. Your request stays in this tab until you export it or send it to Build.</p>
      <button className="chip" disabled={!requirements} onClick={()=>{
        if((s.answers.task||s.attachment)&&!confirm("Replace the builder task and attachment?"))return;
        s.attach({kind:"designBrief",text:instruction});
        s.setAnswers({...s.answers,goal:"Web design",task:"Implement the attached design request.",workflow:"Follow references/design-brief.md and verify the result.",output:"Responsive interface and test report",checks:"Verify layout and keyboard navigation."});
        s.go("build")
      }}>Build a skill from this brief →</button>
    </section>
    <section className="paper agent-file">
      <div className="toolbar" role="group" aria-label="File format">
        {["agent.md","SKILL.md"].map((name,i)=><button key={name} className="chip" aria-pressed={skill===!!i} onClick={()=>toggle(!!i)}>{name}</button>)}
      </div>
      <p>{skill?"Save as implement-design/SKILL.md for reuse in a compatible agent.":"Give this file to your coding agent with the project."}</p>
      <pre tabIndex={0}>{requirements?text:"Your design request will appear here with implementation steps and acceptance checks."}</pre>
      <button className="button" disabled={!requirements} onClick={()=>saveDocument(filename,text,"text/markdown")}>Download {filename} ↓</button>
    </section>
  </div>
}
