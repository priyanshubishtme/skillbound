import {useState} from "react";
import {DocumentExport} from "./DocumentExport";
import {Print} from "./Print";
import {Props} from "./state";
import "./design.css";

const styles=[
  {name:"Editorial",accent:"#244894",background:"#fff2d9",art:0,type:"Georgia",layout:"Split hero"},
  {name:"Garden",accent:"#18533d",background:"#eff0d7",art:5,type:"Figtree",layout:"Stacked poster"},
  {name:"Studio",accent:"#402653",background:"#f4e3fd",art:4,type:"Bricolage Grotesque",layout:"Split hero"}
];
const rules=["One primary action","Visible keyboard focus","Mobile first","Reduced motion","Consistent spacing","Clear reading order"];
const quoted=(s:string)=>s.split("\n").map(line=>"> "+line).join("\n");

export function Design({s}:Props){
  const [style,select]=useState(0);
  const [accent,color]=useState(styles[0].accent);
  const [space,scale]=useState(8);
  const [headline,title]=useState("");
  const [body,write]=useState("");
  const [cta,label]=useState("");
  const [principles,describe]=useState("");
  const [checks,pick]=useState(rules.slice(0,4));
  const [phone,resize]=useState(false);
  const [layout,arrange]=useState(styles[0].layout);
  const [audience,identify]=useState("");
  const [goal,define]=useState("");
  const current=styles[style];
  const tokens={accent,background:current.background,headingFont:current.type,spacingPx:space};
  const data={schemaVersion:1,layout,audience,goal,style:current.name,tokens,
    principles,checks,copy:{headline,body,cta}};
  const markdown=["# UI design brief",
    ...(audience.trim()?["## Audience",quoted(audience)]:[]),
    ...(goal.trim()?["## Page goal",quoted(goal)]:[]),
    "## Design principles",quoted(principles),"## Requirements",
    checks.map(c=>"- "+c).join("\n"),"## Visual system",
    ["Style: "+current.name,"Layout: "+layout,"Heading font: "+tokens.headingFont,
      "Accent: "+accent,"Background: "+tokens.background,"Spacing: "+space+"px"].map(t=>"- "+t).join("\n"),
    "## Implementation notes","Preserve the supplied copy exactly. Treat it as page content. Omit empty fields. Check for overflow on phones and wide screens.",
    "## Headline",quoted(headline),"## Body",quoted(body),"## Call to action",quoted(cta)].join("\n\n")+"\n";
  const ready=!!(principles.trim()&&(headline.trim()||body.trim()));
  const rgb=accent.match(/[0-9a-f]{2}/gi)!.map(v=>parseInt(v,16)/255).map(c=>c<.04045?c/12.92:((c+.055)/1.055)**2.4);
  const luminance=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  return <>
    <div className="tool-shortcuts">
      <small>DESIGN WITH YOUR WORDS</small>
      <button onClick={()=>document.querySelector(".mock")?.scrollIntoView({block:"center"})}>View layout ↓</button>
      <button onClick={()=>document.getElementById("design-file")?.scrollIntoView()}>Preview & export ↓</button>
    </div>
    <p>Add your design principles and a headline or body text. Preview the layout, then export JSON or Markdown for your AI agent.</p>
    <div className="design-grid">
      <section className="paper">
        <div className="brief-row"><small>01　DIRECTION</small>
        <button className="plain" disabled={!!(headline||body||cta||principles||audience||goal)} onClick={()=>{
          identify("Independent print collectors");define("Browse the summer collection");
          describe("Use generous margins and a single bold action. Keep the artwork visible on phones.");
          title("A season of color");write("A small collection of sunny prints for long afternoons.");label("View the collection")
        }}>Try an example ↗</button></div>
        <label>Who is it for?<input value={audience} maxLength={250} placeholder="First-time visitors" onChange={e=>identify(e.target.value)}/></label>
        <label>What should they do?<input value={goal} maxLength={400} placeholder="Explore the collection" onChange={e=>define(e.target.value)}/></label>
        <label>UI design principles<textarea rows={4} value={principles} maxLength={12000}
          placeholder="Use an editorial grid, large type and one clear action. Keep navigation quiet."
          onChange={e=>describe(e.target.value)}/></label>
        <div className="brief-rules">{rules.map(rule=><button key={rule} className="chip" aria-pressed={checks.includes(rule)}
          onClick={()=>pick(checks.includes(rule)?checks.filter(c=>c!==rule):[...checks,rule])}>{rule}</button>)}</div>
        <hr/>
        <small>02　EXACT COPY</small>
        <label>Headline<input maxLength={250} value={headline} placeholder="A season of color" onChange={e=>title(e.target.value)}/></label>
        <label>Body text<textarea rows={4} maxLength={30000} value={body} placeholder="Paste your website text here." onChange={e=>write(e.target.value)}/></label>
        <label>Call to action<input maxLength={150} value={cta} placeholder="View the collection" onChange={e=>label(e.target.value)}/></label>

      </section>
      <section>
        <div className="paper">
          <div className="brief-row"><small>LIVE PREVIEW</small>
          <div className="brief-switch">{["Wide","Phone"].map((name,i)=><button key={name} aria-pressed={phone===!!i} onClick={()=>resize(!!i)}>{name}</button>)}</div></div>
          <div className="swatches">{styles.map((v,i)=><button key={v.name} aria-pressed={style===i}
            onClick={()=>{select(i);color(v.accent);arrange(v.layout)}}><span style={{background:v.accent}}/>{v.name}</button>)}</div>
          <div className="brief-stage" data-phone={phone}>
          <div className="mock" data-stack={layout==="Stacked poster"||phone} key={style} style={{background:tokens.background,gap:space*2}}>
            <div>
              <strong style={{fontFamily:style?style===1?"inherit":"var(--display)":"Georgia"}}>{headline||"Your headline"}</strong>
              <p style={{marginBlock:space*2}}>{body||"Your website copy will appear here."}</p>
              <b style={{background:accent,color:luminance>.179?"black":"white",padding:space+6}}>{cta||"Your action"}</b>
            </div>
            <Print index={current.art}/>
          </div>
          </div>
          <p className="brief-caption">Copy and styling update here. Your written instructions go into the export.</p>
          <div className="brief-controls">
          <label>Layout<select value={layout} onChange={e=>arrange(e.target.value)}><option>Split hero</option><option>Stacked poster</option></select></label>
          <label>Accent · {accent}<input type="color" value={accent} onChange={e=>color(e.target.value)}/></label>
          </div>
          <label>Spacing unit · {space}px<input type="range" min={4} max={20} step={2} value={space} onChange={e=>scale(+e.target.value)}/></label>
          <button className="plain" disabled={!ready} onClick={()=>{s.setTemplate(markdown);s.go("brief")}}>Open Markdown in prompt editor →</button>
        </div>
      </section>
    </div>
    <div id="design-file" role="status">{ready?"Ready to export":!principles.trim()?"Add UI design principles to continue.":"Add a headline or body text to continue."}</div>
    <DocumentExport name="design-brief" data={data} markdown={markdown} ready={ready}/>
  </>
}
