import "./inspector.css";
import {risk,Scan} from "./state";

// The lens follows the request lifecycle. No synthetic progress or trust score.
export function Inspector({busy,scan,review}:{busy:string;scan?:Scan;review?:()=>void}){
  const report=scan?.report;
  const status=busy?"working":report?risk(report.score):"ready";
  return <section className="inspector" data-status={status} aria-label="Scan status">
    <svg viewBox="0 0 246 146" aria-hidden="true" fill="none" stroke="#173632" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="95" cy="86" r="76" fill="#ffcd69" stroke="none"/>
      <path d="M19 146Q22 106 69 100L113 99Q147 104 160 146" fill="#285451"/>
      <path d="M73 85L70 108L92 132L108 107L106 86" fill="#df9361"/>
      <path d="M63 101L91 132L72 124L60 136L52 106M108 100L92 132L112 124L122 133L127 105" fill="#faf1d9"/>
      <path d="M45 60Q27 22 69 13Q118 -1 132 40L121 81L54 86Z" fill="#243b3b"/>
      <path d="M52 55Q38 46 40 63Q42 76 55 75Q66 106 98 101Q128 98 124 49L103 31Q95 50 72 48L81 35Q70 50 52 55" fill="#f7b47c"/>
      <path d="M60 47L74 44M102 44L115 47M90 59L94 71L89 73M83 82Q90 88 99 80"/>
      <g fill="#fffae7"><circle cx="69" cy="61" r="14"/><circle cx="109" cy="61" r="14"/></g>
      <path d="M83 59L95 59M74 59V64M114 59V64" strokeWidth="5"/>
      <path d="M58 19Q66 27 94 17M46 35L59 27" stroke="#53817b"/>
      <g transform="rotate(8 182 93)">
        <rect x="148" y="42" width="77" height="103" rx="6" fill="#fffbee"/>
        <path d="M161 56H195M161 80H209M161 92H198M161 104H211M161 116H190M161 129H201" strokeWidth="4"/>
        <path d="M162 68H208" stroke="#d9943b" strokeWidth="5"/>
      </g>
      <g className="inspection-lens">
        <path d="M156 97L128 131" strokeWidth="14"/><path d="M156 97L128 131" stroke="#e9a347" strokeWidth="7"/>
        <circle cx="174" cy="76" r="31" fill="#e2fff4" strokeWidth="6"/>
        <path d="M157 67H187M157 77H192M157 87H179" strokeWidth="5"/>
        <path d="M157 58Q166 50 179 52" stroke="#fff" strokeWidth="5"/>
        <path d="M106 146L115 123Q120 110 129 115L140 124Q148 131 137 139L131 146" fill="#f7b47c"/>
        <path d="M123 119L130 125M119 126L125 131"/>
      </g>
    </svg>
    <div aria-live="polite">
      <small>{busy?"IN PROGRESS":report?"SCAN RESULT":"STATIC ANALYSIS"}</small>
      <h3>{busy|| (report?scan?.name:"What’s in this skill?")}</h3>
      <p>{busy?"Keep this tab open while the checks run.":report?
        report.files+" files inspected · "+report.count+" findings. "+(report.score>=70?"Blocked from builds.":report.score>=30?"Review the findings before accepting this source.":"Review the instructions before use."):
        "Check files for hidden instructions, risky commands, credential access and network calls without running the skill."}</p>
      {report&&!busy&&<button className="plain" onClick={review??(()=>document.getElementById("report")?.scrollIntoView())}>{review?"Review in Scan →":"Read inspection report ↓"}</button>}
    </div>
    {report&&!busy&&<div className="risk-stamp"><b>{report.score}<small>/100</small></b>{status} risk</div>}
  </section>
}
