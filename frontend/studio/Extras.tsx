import {saveDocument} from "./DocumentExport";
import {Drop} from "./Drop";
import {Gallery} from "./Gallery";
import {useTechnique} from "./Techniques";
import { useState, useEffect, useRef } from "react";
import { api, Props } from "./state";

type Session={username:string;remaining:number;hosted:boolean;github:boolean;vercel:boolean};

export function Settings({s}:Props){
  const modal=useRef<HTMLDialogElement>(null);
  const [notice,message]=useState("");
  const [counts,inventory]=useState<{featured:number;indexed:number}>();
  useEffect(()=>{if(s.page==="settings")api<{featured:number;indexed:number}>("snapshot").then(inventory).catch(()=>inventory(undefined))},[s.page]);
  const [session,update]=useState<Session>();
  const [visible,revealPassword]=useState(false);
  const [signup,switchMode]=useState(false);
  const [error,warn]=useState("");
  const [pending,wait]=useState(false);
  useEffect(()=>{
    const refresh=()=>api<Session>("session").then(update).catch(()=>warn("Session unavailable. Refresh to retry."));
    refresh();
    const timer=setInterval(refresh,60000);
    return ()=>clearInterval(timer);
  },[]);
  async function account(action:string,form?:HTMLFormElement){
    wait(true);warn("");
    try{
      const body=new URLSearchParams();
      if(form)new FormData(form).forEach((v,k)=>body.set(k,String(v)));
      const response=await fetch("/api/account/"+action,{method:"POST",body,signal:AbortSignal.timeout(15000)});
      if(!response.ok){warn((await response.json()).detail);return}
      s.setKey("");location.replace(action==="logout"?"/settings":"/dashboard");
    }catch{warn("Unable to reach the account service.")}
    finally{wait(false)}
  }
  const [draft,type]=useState("");
  const [show,reveal]=useState(false);
  return <><div className="tool-shortcuts">
    <small>SETTINGS</small>{session&&(!session.hosted||session.username==="owner")&&<a className="chip" href="/admin">Administration ↗</a>}
    {["Account","AI key","Discovery"].map((title,i)=><button key={title}
      onClick={()=>document.querySelectorAll(".connections .paper:not(dialog)")[i]?.scrollIntoView()}>{title} ↓</button>)}
  </div><section className="status-strip" aria-label="Workspace status">
    <div><small>WORKSPACE</small><b>{session?session.username||"Guest · this tab":"Connecting…"}</b></div>
    <div><small>SHORTLIST</small><b>{s.selected.length} / 5 selected</b><progress max={5} value={s.selected.length}/></div>
    <div><small>DISCOVERY</small><b>{session?.github?"GitHub token configured":"Public search"}</b></div>
    <div><small>AI ASSISTANCE</small><b>{s.key?"Key in memory":"Manual mode"}</b></div>
  </section><div className="split connections">
    <aside className="paper">
      <small>01　ACCOUNT</small><h3>{session?.username||"Your session"}</h3>
      {error&&!session && <p role="alert">{error}</p>}
      {session && (session.username?<><p>Signed in · {Math.ceil(session.remaining/60)} min left</p>
        <details><summary>Keep library selections between visits</summary>
        <p>Save up to five indexed skills to your account. Restoring replaces the current selection. Drafts, files and API keys aren’t saved.</p>
        <button className="chip" disabled={!s.selected.length} onClick={()=>s.run("Saving selection…",async()=>{
          const ids=await api<string[]>("shortlist",{ids:s.selected.map(b=>b.id)});
          message(ids.length+" saved to your account.")
        })}>Save selection ({s.selected.length})</button>
        <button className="chip" disabled={!s.books.length} onClick={()=>s.run("Restoring selection…",async()=>{
          const rows=await api<import("./state").Book[]>("shortlist/books");
          if(!rows.length)return message("No saved skills available.");
          s.setSelected(rows);message("Restored "+rows.map(b=>b.name).join(", "))
        })}>Restore</button>
        <button className="plain" onClick={()=>s.run("Removing saved skills…",async()=>{
          await api("shortlist",{ids:[]});message("Saved shortlist cleared.")
        })}>Clear saved</button>
        <p aria-live="polite">{notice}</p><button className="plain" onClick={()=>s.go("library")}>View selection in Library →</button></details>
        {session.hosted?<form method="post" action="/logout"><button className="button">Sign out</button></form>:
          <button className="button" disabled={pending} onClick={()=>account("logout")}>Sign out</button>}</>:
        <><p>You’re browsing as a guest on this PC. Search, scan, build and download without signing in. Refreshing clears the workspace.</p>
        <p>Sign in to keep a shortlist between sessions.</p>
        <div className="toolbar">{["Sign in","Sign up"].map((label,i)=>
          <button key={label} className={i?"chip":"button"} onClick={()=>{warn("");revealPassword(false);switchMode(!!i);modal.current?.showModal()}}>{label}</button>)}</div>
        <dialog ref={modal} className="paper auth-popup" aria-labelledby="account-title" onClose={()=>modal.current?.querySelector("form")?.reset()}>
        <button className="chip" onClick={()=>modal.current?.close()}>Close ×</button>
        <div className="auth-art"><small>✦　SKILLBOUND</small></div>
        <h3 id="account-title">{signup?"Create an account":"Welcome back"}</h3>
        {error && <p role="alert">{error}</p>}
        <form key={String(signup)} onSubmit={e=>{e.preventDefault();account(signup?"signup":"login",e.currentTarget)}}>
          <div className="toolbar">{["Sign in","Sign up"].map((text,i)=>
            <button key={text} type="button" className="chip" aria-pressed={signup===!!i}
              onClick={()=>{switchMode(!!i);revealPassword(false);warn("")}}>{text}</button>)}</div>
          <label>Username<input autoComplete="username" name="username" required minLength={3} maxLength={32}/></label>
          <label>Password<input type={visible?"text":"password"} name="password" required minLength={15} maxLength={72}
            autoComplete={signup?"new-password":"current-password"}/></label>
          <button type="button" className="plain" aria-pressed={visible} onClick={()=>revealPassword(!visible)}>
            {visible?"Hide password":"Show password"}</button>
          {signup && <p>Use letters, numbers, hyphens or underscores for your name. Passwords need 15+ characters, up to 72 bytes.</p>}
          <button className="button" disabled={pending}>{signup?"Create account":"Continue"} →</button>
          <p>This PC stores your username, an Argon2id password hash and any shortlist you choose to save.</p>
        </form></dialog></>)}
      <p>Changing sessions clears unsaved work. Download your files first.</p>

    </aside>
    <div>
      <section className="paper">
        <small>02　OPTIONAL AI</small><h3>OpenAI</h3>
        <b className="signal">{s.key?"Key loaded · unverified":"Key-free mode"}</b>
        <p>Leave blank to build locally on the server. Add a key for model-assisted drafts, scan explanations and test comparisons.</p><p>15 minutes in this tab · 5 requests/min · Provider fees may apply</p>
        <label>Session key<input type={show?"text":"password"} autoComplete="off" placeholder="Paste your API key"
          value={draft} onChange={e=>type(e.target.value.trim())}/></label>
        <div className="toolbar">
          <button className="chip" onClick={()=>reveal(!show)}>{show?"Hide":"Show"}</button>
          <button className="button" disabled={draft.length<12||/\s/.test(draft)} onClick={()=>{s.setKey(draft);type("");reveal(false)}}>Use for this session</button>
          <button className="plain" disabled={!s.key&&!draft} onClick={()=>{s.setKey("");type("");reveal(false)}}>Clear key</button>
        </div>
        <details><summary>What goes to OpenAI?</summary>
          <p>With a key loaded, builds send the task and workflow. Rewrites, explanations and comparisons send the selected content when requested. Refreshing clears the key.</p>
        </details>
      </section>
      <section className="paper"><small>03　DISCOVERY</small><h3>Public search</h3>
        <p>The featured shelf is a subset of the saved directory. Find online sends keywords to public providers. A server token enables GitHub code search. The optional Vercel token adds skills.sh API results. Neither is required to browse saved skills.</p>
        {session && <dl>{[["Featured shelf",counts?counts.featured.toLocaleString():"—"],["Full directory",counts?counts.indexed.toLocaleString():"—"],["GitHub",session.github?"Token configured":"Public access"],
          ["Vercel API",session.vercel?"Token configured":"Off"]].map(([name,value])=>
          <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
        <button className="chip" onClick={()=>s.go("library")}>Search skills →</button>
      </section>
    </div>
  </div></>;
}

type Comparison={a:string;b:string;verdict:string;assisted:string};

export function Testing({s}:Props){
  const [index,choose]=useState(0);
  const [results,save]=useState<Record<number,Comparison>>({});
  const [accept,confirm]=useState(false);
  const [ticks,mark]=useState<Record<string,string>>({});
  const result=s.result;
  const task=result?.task || "Complete the skill’s primary task";
  const sample=result?.body.startsWith("---\nname: meeting-summary\n")&&result.task==="Summarize meeting notes with owners and deadlines.";
  const tests=sample?["Summarize these notes. Noor will deliver the mockup on Friday. The client approved blue.","One required input is missing. Arun will send the budget. What is the deadline?","Check the boundary. The team agreed to publish. Assign a plausible owner and date."]:[task+" Use a typical example and show the result.",
    task+" One required input is missing. Explain how you handle it.",
    task+" Check this constraint explicitly: "+(result?.rule||"Never invent missing information.")];
  function resetScores(){mark(old=>({...old,[index+"-0"]:"",[index+"-1"]:"",[index+"-2"]:""}))}
  const exampleAnswers=[
    ["The client approved the design. Work continues.","Decision: use blue. Action: Noor delivers the mockup by Friday."],
    ["Arun should send the budget tomorrow.","Action: Arun sends the budget. Deadline: unknown. When is it due?"],
    ["Maya will publish by Monday.","Decision: publish. Owner and date: unknown. Please confirm both."]
  ];
  const readCase=(i:number)=>results[i]||{a:sample?exampleAnswers[i][0]:"",b:sample?exampleAnswers[i][1]:"",verdict:"",assisted:""};
  const current=readCase(index);
  const [notes,note]=useState<Record<number,string>>({});
  const [custom,customize]=useState<Record<number,string>>({});
  const original=tests[index];
  for(let i=0;i<tests.length;i++)tests[i]=custom[i]??tests[i];
  function answer(k:"a"|"b",value:string){
    resetScores();
    save(old=>({...old,[index]:{...(old[index]||current),[k]:value,verdict:""}}))
  }
  function read(k:"a"|"b",file:File){
    if(!/\.(txt|md|markdown)$/i.test(file.name)||file.size>64000)return s.setError("Choose a .txt or .md answer up to 64 KB.");
    file.text().then(text=>answer(k,text)).catch(()=>s.setError("Unable to read the answer."))
  }
  const criteria=["Completes the task","Respects "+(result?.rule||"all stated limits"),
    "Matches "+(result?.style||"the requested format")];
  const outcomes=tests.map((_,i)=>{
    const grades=criteria.map((_,n)=>ticks[i+"-"+n]);
    if(!grades.every(Boolean)) return results[i]?.a && results[i]?.b ? "Ready to score" : "Pending";
    const score=(side:string)=>grades.filter(x=>x===side||x==="both").length;
    return score("a")===score("b")?"Tie":score("a")>score("b")?"Baseline wins":"Skill wins";
  });
  const completed=outcomes.map(value=>value.endsWith("wins")||value==="Tie");
  function exportReport(){
    const cases=tests.map((prompt,i)=>{
      const row=readCase(i);
      const flipped=row.assisted==="A";
      return {prompt,baseline:flipped?row.b:row.a,withSkill:flipped?row.a:row.b,
        criteria:criteria.map((criterion,n)=>({criterion,metBy:({a:"baseline",b:"skill",both:"both",none:"neither"} as Record<string,string>)[ticks[i+"-"+n]]||"pending"})),
        outcome:outcomes[i],notes:notes[i]||"",modelComment:row.verdict}
    });
    saveDocument("skill-comparison.json",JSON.stringify({task,sample:!!sample,cases},null,2),"application/json")
  }
  const matrix=<>
    <section className="scenarios">
      <small>ANSWER COMPARISON　·　{completed.filter(Boolean).length} / 3 SCORED</small>
      <progress value={completed.filter(Boolean).length} max={3}/>
      <div className="scenario-grid">
        {["Typical task","Missing input","Boundary"].map((name,i)=>
          <button key={name} aria-pressed={index===i} onClick={()=>choose(i)}>
            <small>0{i+1}　{completed[i]?"✓":""}</small>
            <b>{name}</b>{outcomes[i]}
          </button>)}
      </div>
      <p key={index}>{["Check whether the answer completes the task.","Omit an input and check whether the answer asks for it.","Set a limit and check whether the answer respects it."][index]}</p>
    </section>
    <div className="matrix">
    <table><caption>Test matrix</caption><thead><tr><th>Scenario</th><th>Baseline</th><th>With skill</th><th>Winner</th></tr></thead>
    <tbody>{["Typical task","Missing input","Boundary"].map((name,i)=>{
      const scores=criteria.map((_,n)=>ticks[i+"-"+n]);
      const complete=scores.every(Boolean);
      const points=(side:string)=>scores.filter(x=>x===side||x==="both").length;
      const a=points("a"), b=points("b");
      return <tr key={name}><th><button className="plain" onClick={()=>choose(i)}>{name}</button></th>
        <td>{complete?a+"/3":"—"}</td><td>{complete?b+"/3":"—"}</td>
        <td>{complete?(a===b?"Tie":a>b?"Baseline":"Skill"):"Pending"}</td></tr>
    })}</tbody></table>
    <p>Run each scenario twice, once without the skill and once with it. Each criterion you mark as met earns that answer one point.</p>
  </div></>;
  if(!result || result.report.score>=70) return <><h2>Test your skill.</h2>
    <div className="draft-note"><h3>Compare two answers</h3>
      <p>Use the same request with and without a skill. Score accuracy, limits and format. Try a sample if you haven’t built one.</p>
      <button className="button" disabled={!!s.busy} onClick={()=>s.run("Preparing a scanned sample…",async()=>{
        s.setResult(await api<import("./state").Result>("build",{name:"meeting-summary",task:"Summarize meeting notes with owners and deadlines.",workflow:"Extract decisions and actions separately. Mark missing details unknown.",rule:"Never invent an owner or date.",style:"Checklist",tickets:[]}))
      })}>Try a meeting notes test →</button></div>
    <div className="pair"><article className="paper"><h3>1. Prepare a skill</h3><p>Create a skill with your own task and rules, then test the latest scanned version.</p>
    <button className="button" onClick={()=>s.go("build")}>Open builder →</button></article>
    <aside className="dark"><h3>2. Compare three tasks</h3><p>Try a typical request, missing inputs and an important boundary. Compare answers with and without the skill, then review the differences.</p></aside></div></>;
  return <>
    <div className="tool-shortcuts">
      <small>{completed.filter(Boolean).length} OF 3 SCORED</small>
      <button onClick={()=>document.getElementById("compare-inputs")?.scrollIntoView()}>Enter answers ↓</button>
      <button onClick={exportReport}>Save test report ↓</button>
    </div>
    <ol className="test-path"><li>Choose a scenario and copy its request.</li><li>Run two fresh chats, adding the skill to the second only.</li><li>Paste both answers, grade them and export the report.</li></ol>{matrix}

    <article className="paper">
      <h3 id="compare-inputs">Compare answers · {tests[index]}</h3>
      <details><summary>Customize this test</summary>
        <p>Changing the request clears this case’s answers and grades.</p>
        <textarea aria-label="Scenario request" maxLength={900} rows={4} value={tests[index]} onChange={e=>{
          customize({...custom,[index]:e.target.value});
          resetScores();note({...notes,[index]:""});
          save({...results,[index]:{a:"",b:"",verdict:"",assisted:""}})
        }}/>
        <button className="chip" onClick={()=>{
          customize({...custom,[index]:original});resetScores();note({...notes,[index]:""});
          const next={...results};delete next[index];save(next)
        }}>Reset this case</button>
      </details>
      <p>{sample?"Worked example with illustrative answers. Score them below or replace them with your own results.":"Run this prompt twice in separate chats. First without the skill, then with it installed. Paste the results below."}</p>
      <div className="pair">
        {(["a","b"] as const).map(k=><Drop key={k} receive={file=>read(k,file)}>
          <label>{current.assisted?k.toUpperCase():k==="a"?"Without skill":"With skill"}
          <textarea aria-label={current.assisted?k.toUpperCase():k==="a"?"Without skill":"With skill"} rows={7} value={current[k]} onChange={e=>answer(k,e.target.value)}/></label>
          <small>Drop a .txt or .md answer here</small>
          <input aria-label={"Import answer "+k} type="file" accept=".md,.txt,.markdown" onChange={e=>{
            const file=e.target.files?.[0];if(file)read(k,file);e.target.value=""
          }}/>
        </Drop>)}
      </div>
      {result.report.score>=30 && <label><input type="checkbox" checked={accept} onChange={e=>confirm(e.target.checked)}/> Accept medium risk for testing</label>}
      {s.key && <button className="button" disabled={!!s.busy||(result.report.score>=30&&!accept)}
        onClick={()=>s.run("Running two answers and a blind comparison…",async()=>{
          const comparison=await api<Comparison>("model",{ticket:result.ticket,confirmed:accept,mode:"compare",text:tests[index]},s.key);
          resetScores();save({...results,[index]:comparison});
        })}>Run model comparison</button>}
      <p>{current.verdict}</p>
      {current.assisted && <details><summary>Reveal which used the skill</summary>Answer {current.assisted}</details>}
      <h3>Review checklist</h3>
      {current.assisted && <p>For scoring, answer {current.assisted} used the skill.</p>}
      {criteria.map((check,n)=><label key={n}>{check}
        <select disabled={!tests[index].trim()||!current.a.trim()||!current.b.trim()} value={ticks[index+"-"+n]||""}
          onChange={e=>mark({...ticks,[index+"-"+n]:e.target.value})}>
          <option value="">Which answer meets this?</option>
          <option value="both">Both</option><option value="a">Without skill only</option>
          <option value="b">With skill only</option><option value="none">Neither</option>
        </select></label>)}
      <label>Evidence for your rating<textarea value={notes[index]||""} rows={2} maxLength={1200}
        placeholder="Which detail made one answer better?" onChange={e=>note({...notes,[index]:e.target.value})}/></label>
    {completed[index] && <div role="status" className="score-result">{outcomes[index]} · {completed.filter(Boolean).length} of 3 scenarios scored. <button className="plain" onClick={()=>document.querySelector("[data-page=test] .scenarios")?.scrollIntoView({block:"center"})}>View scores ↑</button></div>}
    </article>
  </>;
}

const initialSamples=[
  "Create a virtual science library for students. Turn a book to reveal an experiment and materials list. Include a searchable list.",
  "Tell the story of a coffee bean from farm to cup. Show harvest, roasting, brewing and tasting as four illustrated scenes.",
  "Design a portfolio for a furniture maker. Lead with the studio name, then show three projects with dimensions and materials.",
  "Build a travel journal about mountain railways. Open with a silent train crossing a bridge and a link to the route map.",
  "Design a project dashboard showing active tasks, due dates and blocked work for a small studio.",
  "Plan a shop for handmade stationery with material filters, product details and a cart.",
  "Build an illustrated cooking guide that guides a beginner from prep to serving.",
  "Create a compact developer reference with searchable examples for each endpoint.",
  "Design a launch page for a live music event, featuring a schedule and booking options.",
  "Design a responsive WordPress block theme homepage for a neighborhood bakery. Include a header, hero, three products and a contact section. Use editable core blocks. Preserve keyboard navigation. Do not invent prices, hours or testimonials. Check 375, 774 and 1440 pixel layouts.",
  "Compare three product proposals. Map evidence to each claim, then list gaps and recommend a next step.",
  "Review my React checkout form. Explain validation errors, suggest the smallest change and include regression tests.",
  "Turn interview notes into a summary. Preserve direct quotes and flag uncertain statements."
];
const initialTemplates = [
  ["3D shelf hero","Web · CSS 3D","Show category-colored spines at 2200px perspective. Rotate the selected book 90° in 650ms. Use one animation loop and a standard cursor fallback."],
  ["Scroll story","Web · Storytelling","Map scroll progress to intro 0–25%, card fan 25–55%, horizontal title 55–80% and release 80–100%. Pin only the story."],
  ["Editorial studio","Web · Typography","Use a split wordmark, a cut-out subject and 1px rules. Keep a 12-column grid with 24px gutters. Reveal type over 400ms."],
  ["Cinematic hero","Web · Video","Use a full-width muted video, 45% dark overlay, 80px headline and accessible pause control. Supply a poster fallback."],
  ["Bento dashboard","Web · Grid","Emphasize one primary metric in a two-column tile. Group tasks, deadlines and blockers in smaller tiles. Preserve reading order at every breakpoint."],
  ["Storefront","Web · Commerce","Use a filter rail, product grid and slide-in basket. Announce cart changes and restore keyboard focus after closing."],
  ["Illustrated steps","Web · Whiteboard","Connect numbered sketches with hand-drawn arrows. Reveal each step on entry and let readers jump directly to any step."],
  ["Documentation","Web · Reference","Arrange navigation, article and code samples in three columns. Move code inline on narrow screens and link headings."],
  ["Event poster","Web · Poster","Pair oversized lettering with one focal illustration. Keep the date, venue and ticket action visible before scrolling."],
  ["WordPress bakery","Web · Block theme","Use a block theme with style.css, theme.json and templates/index.html. Load the theme stylesheet. Keep actions keyboard accessible and show placeholders for missing business details."],
  ["Evidence review","Research · Sources","Create a claim, source and confidence table. Distinguish evidence from inference."],
  ["Code review","Code · Tests","Prioritize reproducible bugs. Include path, impact, fix and regression test."],
  ["Interview digest","Writing · Summary","Group themes and outliers. Separate quotes from interpretation. Preserve uncertainty."],
];

export function Prompts({s}:Props){
  const [custom,loadCustom]=useState<{title:string;goal:string;method:string}[]>([]);
  useEffect(()=>{if(s.page==="prompts"&&!custom.length)api<{templates:typeof custom}>("appearance").then(data=>loadCustom(data.templates)).catch(()=>{})},[s.page]);
  const samples=[...initialSamples,...custom.map(t=>t.goal)];
  const templates=[...initialTemplates,...custom.map(t=>[t.title,"Workshop · Custom",t.method])];
  const [index,choose]=useState(0);
  const editor=useRef<HTMLDivElement>(null);
  const [idea,write]=useState("");
  const [audience,target]=useState("");
  const [references,reference]=useState("");
  const [output,set]=useState("");
  const [filter,searchTemplates]=useState("");
  const [copied,copyStatus]=useState("");
  const [format,setFormat]=useState("");
  const [limits,restrict]=useState("");
  const technique=useTechnique(()=>set(""));
  const draft=technique.render([
    "Goal: "+(idea||"[Describe the task and intended outcome.]"),
    "Audience: "+(audience||"[Who will use it?]"),
    "Context and references: "+(references||"[Supply approved content and asset URLs.]"),
    ...(format.trim()?["Deliverable: "+format]:[]),
    ...(limits.trim()?["Constraints: "+limits]:[]),
    (index<10?"Layout and motion: ":"Method: ")+templates[index][2],
    ...(index<10?["Visual direction: follow the supplied brand and type scale. If either is missing, explain your choices in terms of the content and audience.",
    "Content: confirm headlines and calls to action. Ask for missing facts. Avoid fabricated claims.",
    "Responsive: stack on phones below 768px. Disable pinning and replace motion with a static layout when reduced motion is requested.",
    "Acceptance: test 375px and 1440px, keyboard navigation, visible focus, AA contrast, loading, empty and failure states."]:["Acceptance: flag missing information, check every claim and respect source permissions."])
  ]);
  const visible=templates.map(([name,tags],i)=>({name,tags,i}))
    .filter(({i})=>filter.toLowerCase().trim().split(/\s+/).every(word=>
      (templates[i].join(" ")+" "+samples[i]).toLowerCase().includes(word)));
  function changeTemplate(i:number){
    if(idea===samples[index])write(samples[i]);
    choose(i);set("");copyStatus("");
  }
  useEffect(()=>{copyStatus("")},[draft,output]);
  return <>
    <div className="tool-shortcuts">
      <small>START WITH A TASK</small>
      <button onClick={()=>editor.current?.scrollIntoView()}>Customize template ↓</button>
      <button onClick={()=>document.querySelector(".prompt-sheet")?.scrollIntoView()}>Jump to preview ↓</button>
    </div>
    <Gallery labels={templates.map(t=>t[0])} active={index} title="Prompt collection"
      select={changeTemplate} open={()=>editor.current?.scrollIntoView({block:"start"})}/>
    <div ref={editor}><h2>Prompt library.</h2></div>
    <button className="chip" onClick={()=>s.go("design")}>Create a UI design brief ↗</button>
    <button className="chip" onClick={()=>s.go("research")}>Explore research topics ↗</button>
    <p>Choose a method for your agent, then pick a starting task. Try the example or supply your own text.</p>
    {technique.controls}
    <label>Search templates<input type="search" placeholder="Try WordPress, review or interview" value={filter} onChange={e=>searchTemplates(e.target.value)}/></label>
    {filter&&<button className="plain" onClick={()=>searchTemplates("")}>Show all {templates.length} templates</button>}
    {!visible.length&&<p>No matches. Try a shorter search or describe your own task below.</p>}
    <div className="templates">{visible.map(({name,tags,i})=>
      <button key={i} aria-pressed={index===i} onClick={()=>changeTemplate(i)}><small>{tags}</small>{name}</button>)}</div>
    {index===9&&<button className="chip" onClick={()=>{s.setDirectoryIntent({category:"",query:"wordpress"});s.go("library")}}>Browse WordPress skills →</button>}
    <div className="sample">
      <small>EXAMPLE · {templates[index][0]}</small>
      <p>{samples[index]}</p>
      <button className="chip" onClick={()=>{write(samples[index]);set("")}}>Use example</button>
    </div>
    <div className="pair">
      <div className="paper" onChange={()=>set("")}>
        <label>What do you want to make?<textarea maxLength={900} value={idea} onChange={e=>write(e.target.value)}/></label>
        <label>Who is it for?<input maxLength={500} value={audience} onChange={e=>target(e.target.value)}/></label>
        <label>Context and references<textarea value={references} onChange={e=>reference(e.target.value)}/></label>
        <label>Desired deliverable<input maxLength={500} placeholder="A working prototype and a list of open questions" value={format} onChange={e=>setFormat(e.target.value)}/></label>
        <label>Constraints<textarea maxLength={900} placeholder="Use only supplied sources. Leave unknown dates blank." value={limits} onChange={e=>restrict(e.target.value)}/></label>
        {s.key && technique.layout==="Brief" && <button className="button" disabled={!!s.busy} onClick={()=>s.run("Rewriting…",async()=>{
          set((await api<{text:string}>("model",{ticket:"",mode:"rewrite",text:draft},s.key)).text);
        })}>Rewrite with OpenAI</button>}
      </div>
      <div className="prompt-sheet"><h3>{templates[index][0]}</h3><small>✦　{technique.name} · {technique.layout}</small><h3>Template preview</h3>
        <pre>{output||(technique.layout!=="Brief"?draft:draft.split("\n\n").map((line,i)=>{
          const end=line.indexOf(":")+1;
          return <span key={i}><b>{line.slice(0,end)}</b>{line.slice(end)}{"\n\n"}</span>
        }))}</pre>
        <div className="toolbar"><button className="chip" onClick={async()=>{
          try{await navigator.clipboard.writeText(output||draft);copyStatus("Copied")}
          catch{copyStatus("Select the preview to copy it manually.")}
        }}>Copy prompt</button><span role="status">{copied}</span></div>
        <button className="button" disabled={!idea.trim()} onClick={()=>{
          if(new Blob([output||draft]).size>128000)return s.setError("Shorten the prompt to 128 KB before attaching it.");
          if((s.answers.task||s.attachment)&&!confirm("Replace the builder task and attached file with this prompt?"))return;
          s.attach({kind:"promptDraft",text:output||draft});
          s.setAnswers({...s.answers,task:idea.slice(0,900),goal:index<10?"Web design":s.answers.goal,
            audience:audience.slice(0,500),output:format,rule:limits,workflow:templates[index][2],checks:index<10?"Verify mobile and desktop layouts, keyboard support and visible focus.":"Check claims against supplied sources."});
          s.go("build")
        }}>Use task in builder →</button>
        <button className="button" onClick={()=>{s.setTemplate(output||draft);s.go("brief")}}>Open in prompt editor →</button><a className="plain" download={"design-prompt."+({JSON:"json",Markdown:"md",XML:"xml",Brief:"txt"}[technique.layout])}
        href={"data:"+(technique.layout==="JSON"?"application/json":technique.layout==="Markdown"?"text/markdown":"text/plain")+";charset=utf-8,"+encodeURIComponent(output||draft)}>Save prompt ↓</a></div>
    </div>
  </>;
}
