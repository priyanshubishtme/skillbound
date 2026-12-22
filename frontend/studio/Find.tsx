import {QuickSearch} from "./Discovery";
import {useState} from "react";
import {Matches} from "./Matches";
import { Props, initial, Answers } from "./state";
import { questions, follow, outcomes, stages, icons } from "./questions";

export function Find({s}:Props) {
  const [results,show]=useState(false);
  if(results)return <Matches s={s} edit={()=>show(false)}/>;
  const {answers:a,step,setStep} = s;
  const [field,title,choices] = questions[step] || questions[0];
  const focus = follow[a.goal];
  const review = step === questions.length;
  const formats = outcomes[a.goal] || ["Written plan","Checklist","Working example"];
  const change = (key:keyof Answers,value:string)=>s.setAnswers(old=>({...old,[key]:value,
    ...(key==="goal" && value!==old.goal ? {focus:"",output:""} : {})}));
  function jump(i:number){
    setStep(i);
    requestAnimationFrame(()=>{
      const panel=document.querySelector<HTMLElement>(".tile-step");
      panel?.querySelector("h3")?.focus({preventScroll:true});
      panel?.scrollIntoView({behavior:"instant",block:"start"});
    });
  }
  function extra(key:keyof Answers, label:string, placeholder:string){
    return <label>{label}<input maxLength={500} value={a[key]} placeholder={placeholder}
      onChange={e=>change(key,e.target.value)}/></label>;
  }
  const suggestion = a.goal==="Web design" ?
    "Build a fast mobile-first "+(a.focus.toLowerCase()||"site")+" with clear navigation and keyboard access." :
    a.focus==="Meeting notes" ? "Turn meeting notes into decisions and actions with owners and deadlines." :
    "Create "+(a.output.toLowerCase()||"a practical plan")+" for "+(a.focus||a.goal||"my task")+". Include examples and checks.";
  return <>{step===0&&<QuickSearch s={s}/>}<div className="split">
    <aside>
      <h2>Your preferences</h2>
      <p>Pick what matters. Skip anything you’re unsure about.</p>
      <ol className="timeline">
        {stages.map(([name,hint],i)=>
          <li key={name}><button aria-current={i===step?"step":undefined} onClick={()=>jump(i)}>
            <span>{i<step?"✓":i+1}</span>{" "}<div>{name}{" "}<small>{hint}</small></div></button></li>)}
      </ol>
    </aside>
    <div className="paper tile-step">
      <small>STEP {step+1} / 8　·　{stages[step][0]}</small>
      <h3 tabIndex={-1}>{review?"Review your answers":title}</h3>
      {review ? <>
        {questions.map(([k],i)=><button className="line" key={k} onClick={()=>jump(i)}>
          <b>{stages[i][0]}</b><span>{[a[k],...(k==="goal"?[a.focus]:k==="task"?[a.output,a.audience]:k==="style"?[a.checks]:[])].filter(Boolean).join(" · ")||"Not sure"}</span> ✎</button>)}
        <button className="plain" onClick={()=>{s.setAnswers(initial);jump(0)}}>Reset answers</button>
      </> : <>
        <div className="tiles">
          {[...(field==="task"?formats:choices),"Not sure"].map((choice,i)=>{
            const key=field==="task"?"output":field;
            return <button key={choice} aria-pressed={choice===a[key]} onClick={()=>change(key,choice)}>
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d={choice==="Not sure"?"M6 8a6 6 0 1 1 8 5q-2 1-2 3m0 4v.2":icons[(i+step*2)%10]}/></svg>
              {choice}</button>;
          })}
        </div>
        {field==="goal" && focus && <fieldset><legend>What kind?</legend>
          {focus.map(option=><button className="chip" key={option} aria-pressed={a.focus===option}
            onClick={()=>change("focus",option)}>{option}</button>)}</fieldset>}
        <label>{field==="task"?"Describe one task":"Your own answer"}
          {field==="tools" && <small>Tool names only. Never enter passwords or keys.</small>}
          <textarea rows={2} maxLength={650} value={a[field]} onChange={e=>change(field,e.target.value)}
            placeholder={field==="task"?suggestion:"Optional details or examples"}/>
        </label>
        {field==="task" && <>
          <button className="plain" onClick={()=>change("task",suggestion)}>Use this example</button>
          {extra("audience","Who will use the result?","For example, first-time customers")}
        </>}
        {field==="style" && extra("checks","How will you judge the result?","For example, works on a phone at 375px")}
      </>}
      <div className="actions">
        <button disabled={!step} onClick={()=>jump(step-1)}>← Back</button>
        <button className="button" onClick={()=>{
          if(!review) return jump(step+1);
          s.setAnswers({...a,task:!a.task.trim()||a.task==="Not sure"?suggestion:a.task,rule:a.rule==="Not sure"?"":a.rule});
          s.setLogs([]);s.setQuery("");s.setSelected([]);show(true);
          requestAnimationFrame(()=>document.querySelector(".match-results")?.scrollIntoView({behavior:"instant"}));
        }}>{review?"Find matches →":"Next →"}</button>
      </div>
    </div>
  </div></>;
}
