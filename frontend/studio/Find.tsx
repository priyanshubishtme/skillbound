import { Props, initial } from "./state";
import { questions, follow } from "./questions";

export function Find({s}:Props) {
  const {answers:a,step,setStep} = s;
  const [field,title,choices] = questions[step] || questions[0];
  const focus = follow[a.goal];
  const review = step === questions.length;
  const change = (value:string)=>s.setAnswers({...a,[field]:value,
    ...(field==="goal" ? {focus:""} : {})});
  return <div className="split">
    <aside>
      <h2>Find a skill.</h2>
      <p>Choose what fits. You can change any answer before searching.</p>
      <ol className="timeline">
        {[...questions.map(q=>q[0]),"review"].map((name,i)=>
          <li key={name}><button aria-current={i===step?"step":undefined} onClick={()=>setStep(i)}>
            <span>{i<step?"✓":i+1}</span>{name}</button></li>)}
      </ol>
    </aside>
    <div className="paper">
      <small>STEP {step+1} / 8</small>
      <h3>{review?"Review your answers":title}</h3>
      {review ? <>
        {questions.map(([k],i)=><button className="line" key={k} onClick={()=>setStep(i)}>
          <b>{k}</b><span>{a[k] || "Not sure"} {k==="goal" && a.focus}</span> ✎</button>)}
        <button className="plain" onClick={()=>{s.setAnswers(initial);setStep(0)}}>Reset answers</button>
      </> : <>
        <div className="tiles">
          {[...choices,"Not sure"].map(choice=>
            <button key={choice} aria-pressed={choice===a[field]} onClick={()=>change(choice)}>{choice}</button>)}
        </div>
        <label>{field==="task"?"Describe one task":"Your own answer"}
          <textarea rows={2} maxLength={650} value={a[field]} onChange={e=>change(e.target.value)}
            placeholder={field==="tools"?"Names only. Never paste tokens here.":"Optional details or examples"}/>
        </label>
        {field==="goal" && focus && <fieldset><legend>What kind?</legend>
          {focus.map(option=><button className="chip" key={option} aria-pressed={a.focus===option}
            onClick={()=>s.setAnswers({...a,focus:option})}>{option}</button>)}</fieldset>}
      </>}
      <div className="actions">
        <button disabled={!step} onClick={()=>setStep(step-1)}>← Back</button>
        <button className="button" onClick={()=>{
          if(!review) return setStep(step+1);
          s.setAnswers({...a,task:a.task==="Not sure"?"":a.task,rule:a.rule==="Not sure"?"":a.rule});
          s.setQuery(""); s.go("library");
        }}>{review?"Find matches →":"Next →"}</button>
      </div>
    </div>
  </div>;
}

