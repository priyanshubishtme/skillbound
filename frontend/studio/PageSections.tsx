import {Print} from "./Print";

const types=["Text","Feature","Steps","Question","Contact"] as const;
type Kind=typeof types[number];
type Block={id:number;kind:Kind;heading:string;text:string};
export type SitePage={id:number;name:string;headline:string;body:string;cta:string;artNote:string;destination:string;sections:Block[]};
export const blank=(id:number):SitePage=>({id,name:id?"Page "+(id+1):"Home",headline:"",body:"",cta:"",artNote:"",destination:"",sections:[]});
export const sample:SitePage[]=[
  {...blank(0),headline:"A season of color",body:"Three prints from the windowsill of a south-facing studio. Each one is printed by hand in two inks.",cta:"Visit the studio",destination:"Studio visits",artNote:"Use a tall crop of Sunday stems against warm paper.",
    sections:[
      {id:1,kind:"Feature",heading:"Sunday stems",text:"The blue vase came first. The flowers took six tries.\n\nA3 · 30 signed copies · £38"},
      {id:2,kind:"Steps",heading:"From press to post",text:"Choose a print and paper size.\nWe sign and number your copy.\nYour print ships flat in a recycled sleeve."},
      {id:3,kind:"Question",heading:"Does it come framed?",text:"Prints arrive unframed. Both sizes fit standard frames."}]},
  {...blank(1),name:"Studio visits",headline:"See the press at work",body:"Join us on the first Saturday of the month. Bring a sketch and leave with a two-colour proof.",cta:"Reserve a place",
    sections:[{id:1,kind:"Contact",heading:"River Street Print Room",text:"14 River Street, Bristol\nSaturdays, 10 am to 1 pm\nvisits@example.com"}]}
];

export function Sections({rows,update}:{rows:Block[];update:(next:Block[])=>void}){
  function move(i:number,d:number){
    const next=rows.slice();
    next.splice(i+d,0,...next.splice(i,1));
    update(next);
  }
  return <div className="page-blocks">
    <small>03　PAGE SECTIONS</small>
    <p>Choose a section to add below the opening. Use the arrows to change the order.</p>
    {rows.map((b,i)=>{
      const patch=(values:Partial<Block>)=>update(rows.map(row=>row===b?{...b,...values}:row));
      return <fieldset key={b.id}>
        <legend>{i+1} · {b.kind}</legend>
        <label>{b.kind==="Question"?"Question":"Section heading"}<input value={b.heading} onChange={e=>patch({heading:e.target.value})}/></label>
        <label>{b.kind==="Steps"?"Steps, one per line":b.kind==="Question"?"Answer":"Section text"}<textarea rows={4} value={b.text} onChange={e=>patch({text:e.target.value})}/></label>
        <div className="brief-row">
          <button className="chip" disabled={!i} aria-label={"Move section "+(i+1)+" up"} onClick={()=>move(i,-1)}>↑</button>
          <button className="chip" disabled={i===rows.length-1} aria-label={"Move section "+(i+1)+" down"} onClick={()=>move(i,1)}>↓</button>
          <button className="plain" onClick={()=>{if(!(b.heading||b.text)||confirm("Remove this section and its text?"))update(rows.filter(row=>row!==b))}}>Remove</button>
        </div>
      </fieldset>
    })}
    <div className="brief-rules">{types.map(kind=><button key={kind} className="chip" onClick={()=>update([...rows,{id:Math.max(0,...rows.map(b=>b.id))+1,kind,heading:"",text:""}])}>+ {kind}</button>)}</div>
  </div>
}

export function PageBody({rows,art}:{rows:Block[];art:number}){
  return <>{rows.map((b,i)=>{
    const heading=<h4>{b.heading}</h4>;
    if(b.kind==="Question")return <details className="page-part" key={b.id} open>
      <summary>{b.heading||"Question"}</summary><p>{b.text}</p></details>;
    return <section className="page-part" data-kind={b.kind} key={b.id}>
      {b.kind==="Feature"&&<Print index={art+i+1}/>}
      <div>{heading}
      {b.kind==="Steps"?<ol>{b.text.split("\n").filter(line=>line.trim()).map((line,n)=><li key={n}>{line}</li>)}</ol>:<p>{b.text}</p>}</div>
    </section>
  })}</>;
}
