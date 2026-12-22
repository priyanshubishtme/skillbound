import {useState} from "react";
import {DocumentExport,saveDocument} from "./DocumentExport";
import {blank,PageBody,Sections,sample,SitePage} from "./PageSections";
import {Print} from "./Print";
import {Props} from "./state";
import "./design.css";

const layouts=["Split hero","Stacked poster","Image first","Text only"];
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
  const [pages,setPages]=useState([blank(0)]);
  const [active,openPage]=useState(0);
  const [wide,expand]=useState(false);
  const page=pages[active];
  const {headline,body,cta}=page;
  const patch=(values:Partial<SitePage>)=>setPages(pages.map(p=>p===page?{...p,...values}:p));
  function addPage(){
    setPages([...pages,blank(Math.max(...pages.map(p=>p.id))+1)]);
    openPage(pages.length);
  }
  function jump(id:string){
    requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:"start"}));
  }
  const {principles,describe}=s;
  const [extended,extend]=useState(false);
  const [checks,pick]=useState(rules.slice(0,4));
  const [phone,resize]=useState(false);
  const [layout,arrange]=useState(styles[0].layout);
  const [audience,identify]=useState("");
  const [goal,define]=useState("");
  const [fileNotice,notify]=useState("");
  async function restore(file:File){
    try{
      if(file.size>2000000)throw Error();
      const doc=JSON.parse(await file.text());
      const preset=styles.findIndex(v=>v.name===doc.style);
      const {spacingPx,accent}=doc.tokens;
      const text=(value:unknown,max=2000000)=>{
        if(typeof value!=="string"||value.length>max)throw Error();
        return value;
      };
      if(doc.schemaVersion!==1||preset<0||!/^#[0-9a-f]{6}$/i.test(text(accent))||
         !Number.isInteger(spacingPx)||spacingPx<4||spacingPx>20||spacingPx%2||
         !layouts.includes(doc.layout)||!Array.isArray(doc.checks)||
         !doc.checks.every((c:string)=>rules.includes(c)))throw Error();
      const raw=doc.pages??[{name:"Home",copy:doc.copy,sections:[]}];
      if(!Array.isArray(raw)||!raw.length||raw.length>100)throw Error();
      const restored:SitePage[]=raw.map((p,id)=>{
        if(!Array.isArray(p.sections)||p.sections.length>200)throw Error();
        return {id,name:text(p.name,80),headline:text(p.copy.headline,250),body:text(p.copy.body,30000),
          cta:text(p.copy.cta,150),destination:text(p.destination??"",250),artNote:text(p.artNote??"",1200),sections:p.sections.map((b:{kind:SitePage["sections"][number]["kind"];heading:string;text:string},i:number)=>{
            if(!["Text","Feature","Steps","Question","Contact"].includes(b.kind))throw Error();
            return {id:i,kind:b.kind,heading:text(b.heading),text:text(b.text)};
          })};
      });
      const who=text(doc.audience??"",250),why=text(doc.goal??"",400),direction=text(doc.principles,12000);
      if((pages.length>1||headline||body||principles||audience||goal||cta||page.artNote||page.sections.length)&&!confirm("Replace the current brief with this file?"))return;
      identify(who);define(why);describe(direction);pick(doc.checks);
      setPages(restored);openPage(0);select(preset);color(accent);scale(spacingPx);arrange(doc.layout);
      expand(false);notify("Restored "+restored.length+" page(s) from "+file.name);
    }catch{notify("Choose a Skillbound design brief JSON up to 2 MB, with up to 100 pages and 200 sections per page. Your draft is unchanged.")}
  }
  const current=styles[style];
  const tokens={accent,background:current.background,headingFont:current.type,spacingPx:space};
  const content=pages.map(p=>({name:p.name,destination:p.destination,artNote:p.artNote,copy:{headline:p.headline,body:p.body,cta:p.cta},
    sections:p.sections.map(({kind,heading,text})=>({kind,heading,text}))}));
  const data={schemaVersion:1,layout,audience,goal,style:current.name,tokens,
    principles,checks,copy:content[0].copy,pages:content};
  const markdown=["# UI design brief",
    ...(audience.trim()?["## Audience",quoted(audience)]:[]),
    ...(goal.trim()?["## Page goal",quoted(goal)]:[]),
    "## Design principles",quoted(principles),"## Requirements",
    checks.map(c=>"- "+c).join("\n"),"## Visual system",
    ["Style: "+current.name,"Layout: "+layout,"Heading font: "+tokens.headingFont,
      "Accent: "+accent,"Background: "+tokens.background,"Spacing: "+space+"px"].map(t=>"- "+t).join("\n"),
    "## Implementation notes","Create a separate route for each page and link them in the order listed. Keep all copy verbatim. Stack columns on small screens and let long content scroll with the page.",
    ...content.flatMap(({name,copy,sections,artNote,destination},i)=>[
      "## Page "+(i+1),quoted(name),
      ...(copy.headline?["### Headline",quoted(copy.headline)]:[]),
      ...(copy.body?["### Body",quoted(copy.body)]:[]),
      ...(copy.cta?["### Call to action",quoted(copy.cta)]:[]),
      ...(destination?["### Action destination",quoted(destination)]:[]),
      ...(artNote?["### Artwork direction",quoted(artNote)]:[]),
      ...sections.flatMap((b,n)=>["### "+(n+1)+". "+b.kind,quoted(b.heading),quoted(b.text)])
    ])].join("\n\n")+"\n";
  const missing=pages.find(p=>!p.name.trim()||!(p.headline.trim()||p.body.trim())||p.sections.some(b=>!b.text.trim()||(b.kind==="Question"&&!b.heading.trim())));
  const duplicate=new Set(pages.map(p=>p.name.trim().toLowerCase())).size!==pages.length;
  const ready=!!principles.trim()&&!missing&&!duplicate;
  const destinationIndex=pages.findIndex(p=>page.destination.trim()&&p.name.trim().toLowerCase()===page.destination.trim().toLowerCase());
  const rgb=accent.match(/[0-9a-f]{2}/gi)!.map(v=>parseInt(v,16)/255).map(c=>c<.04045?c/12.92:((c+.055)/1.055)**2.4);
  const luminance=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  const requirements=principles.trim();
  const instruction=[
    "# Design implementation instructions",
    "## Project request",quoted(requirements),
    audience&&"Audience: "+quoted(audience),goal&&"Primary action: "+quoted(goal),
    "## Implementation",
    "- Review the existing pages, components and tokens before editing. Keep conventions that fit the request.",
    "- Preserve supplied copy and links. Flag missing assets and facts instead of filling them in.",
    "- Define typography, spacing, colors and interactive states as reusable styles. Follow the supplied design rules first.",
    /form|login|sign[ -]?up|contact/i.test(requirements)&&"- Label each field. Keep entered values after errors and announce success or failure.",
    /shop|product|checkout|cart/i.test(requirements)&&"- Cover unavailable products, empty basket, item changes and checkout confirmation. Only show verified prices.",
    /dashboard|chart|table|report/i.test(requirements)&&"- Give charts text summaries and tables header cells. Handle loading, empty data and service errors.",
    /motion|animat|scroll/i.test(requirements)&&"- Keep scrolling usable without animation and provide a reduced-motion path.",
    /nav|route|page/i.test(requirements)&&"- Connect the page routes. Mark the current location and verify back navigation.",
    ready&&"## Page specification",ready&&markdown,
    "## Acceptance checks",
    ...checks.map(x=>"- "+x),
    "- Verify layout at 320, 768 and 1440 px. Check keyboard order, contrast, wrapping and every action.",
    "- Report the pages changed, checks performed and anything that still needs content or approval."
  ].filter(Boolean).join("\n\n")+"\n";
  return <>
    <div className="agent-plan">
      <section className="paper">
        <small>DESIGN REQUEST</small>
        <h3>What should your agent build?</h3>
        <label>UI design principles<textarea id="principles" rows={7} value={principles} maxLength={12000}
          placeholder="Build a mobile-first shop for handmade ceramics. Use ivory backgrounds, large product photos and a simple checkout."
          onChange={e=>describe(e.target.value)}/></label>
                <button className="plain" disabled={!!(pages.length>1||page.name!=="Home"||page.sections.length||headline||body||cta||principles||audience||goal||page.artNote)} onClick={()=>{
          identify("Independent print collectors");define("Browse the summer collection");
          describe("Use generous margins and a single bold action. Keep the artwork visible on phones.");
          setPages(sample);extend(true);
        }}>Try an example ↗</button>
        <p>Paste your prompt or write the design rules here. The preview updates in this tab using a checklist based on your request.</p>
      </section>
      <section className="paper agent-file">
        <div className="brief-row"><h3>agent.md</h3>
          <button className="button" disabled={!requirements} onClick={()=>saveDocument("agent.md",instruction,"text/markdown")}>Download agent.md ↓</button></div>
        <pre tabIndex={0}>{requirements?instruction:"Your request will become implementation steps and acceptance checks."}</pre>
        <p>Give this file to your coding agent with the project. Ask it to follow agent.md and report what it tested.</p>
        {requirements&&!ready&&extended&&<small>Only the instructions are ready. Finish the page plan below to include it.</small>}
      </section>
    </div>
    <button className="chip expand-plan" aria-expanded={extended} onClick={()=>extend(!extended)}>{extended?"Hide page editor":"Add pages, copy and visual styles"}</button>
    <div hidden={!extended}>
    <details className="resume-brief">
      <summary>Continue from a saved brief</summary>
      <p>Choose a design-brief.json exported here. The file opens in this tab. Download a fresh JSON copy before leaving to keep your changes.</p>
      <input type="file" aria-label="Restore design brief" accept=".json" onChange={e=>{
        const file=e.target.files?.[0];e.target.value="";if(file)void restore(file)
      }}/>
      <p role="status">{fileNotice}</p>
    </details>
    <div id="page-editor" tabIndex={-1} className="brief-rules page-tabs">
      {pages.map((p,i)=><button className="chip" key={p.id} aria-pressed={i===active} onClick={()=>openPage(i)}>{p.name||"Untitled"}</button>)}
      <button className="plain" onClick={addPage}>+ Add page</button>
    </div>
    <div className="design-grid" data-wide={wide}>
      <section className="paper" hidden={wide}>
        <div className="brief-row"><small>01　DIRECTION</small>
</div>
        <label>Who is it for?<input value={audience} maxLength={250} placeholder="First-time visitors" onChange={e=>identify(e.target.value)}/></label>
        <label>What should they do?<input value={goal} maxLength={400} placeholder="Explore the collection" onChange={e=>define(e.target.value)}/></label>

        <div className="brief-rules">{rules.map(rule=><button key={rule} className="chip" aria-pressed={checks.includes(rule)}
          onClick={()=>pick(checks.includes(rule)?checks.filter(c=>c!==rule):[...checks,rule])}>{rule}</button>)}</div>
        <hr/>
        <div className="brief-row"><small>02　PAGE OPENING</small>
          {pages.length>1&&<button className="plain" onClick={()=>{
            if(confirm("Remove this page and all its sections?")){
              setPages(pages.filter(p=>p!==page));openPage(Math.max(0,active-1));
            }
          }}>Remove page</button>}
        </div>
        <label>Page name<input id="page-name" maxLength={80} value={page.name} onChange={e=>patch({name:e.target.value})}/></label>
        <label>Headline<input id="page-headline" maxLength={250} value={headline} placeholder="A season of color" onChange={e=>patch({headline:e.target.value})}/></label>
        <label>Body text<textarea rows={4} maxLength={30000} value={body} placeholder="Paste your website text here." onChange={e=>patch({body:e.target.value})}/></label>
        <label>Call to action<input maxLength={150} value={cta} placeholder="View the collection" onChange={e=>patch({cta:e.target.value,destination:e.target.value?page.destination:""})}/></label>

        {cta&&<label>Where should the button lead?<input maxLength={250} list="destinations" value={page.destination} placeholder="Choose a page or describe the action" onChange={e=>patch({destination:e.target.value})}/></label>}
        <datalist id="destinations">{pages.filter(p=>p!==page).map(p=><option key={p.id} value={p.name}/>)}</datalist>
        <label>Artwork direction<textarea maxLength={1200} rows={2} placeholder="Use the product photo, cropped above the label. Include its alt text." value={page.artNote} onChange={e=>patch({artNote:e.target.value})}/></label>
        <hr/>
        <Sections rows={page.sections} update={sections=>patch({sections})}/>
        <button className="plain" onClick={()=>jump("site-preview")}>Preview this page ↓</button>
      </section>
      <section id="site-preview">
        <div className="paper">
          <div className="brief-row"><button className="plain" onClick={()=>{expand(!wide);jump(wide?"page-editor":"site-preview")}}>{wide?"← Back to editor":"Full preview ↗"}</button>
          <div className="brief-switch">{["Wide","Phone"].map((name,i)=><button key={name} aria-pressed={phone===!!i} onClick={()=>resize(!!i)}>{name}</button>)}</div></div>
          <div className="swatches">{styles.map((v,i)=><button key={v.name} aria-pressed={style===i}
            onClick={()=>{select(i);color(v.accent);arrange(v.layout)}}><span style={{background:v.accent}}/>{v.name}</button>)}</div>
          <div className="brief-controls">
          <label>Layout<select value={layout} onChange={e=>arrange(e.target.value)}>{layouts.map(l=><option key={l}>{l}</option>)}</select></label>
          <label>Accent · {accent}<input type="color" value={accent} onChange={e=>color(e.target.value)}/></label>
          </div>
          <label>Spacing unit · {space}px<input type="range" min={4} max={20} step={2} value={space} onChange={e=>scale(+e.target.value)}/></label>
          <div className="brief-stage" data-phone={phone}>
          <div className="site-sheet" style={{background:tokens.background,"--sheet-accent":accent,"--sheet-space":space+"px","--sheet-type":style===0?"Georgia":style===1?"inherit":"var(--display)"} as React.CSSProperties}>
          {pages.length>1&&<div className="page-links">{pages.map((p,i)=><button key={p.id} aria-current={i===active?"page":undefined} onClick={()=>openPage(i)}>{p.name||"Untitled"}</button>)}</div>}
          <div className="mock" data-image-first={layout==="Image first"} data-stack={layout==="Stacked poster"||layout==="Text only"||phone} key={style} style={{background:tokens.background,gap:space*2}}>
            <div>
              <strong style={{fontFamily:style?style===1?"inherit":"var(--display)":"Georgia"}}>{headline||(!body?"Your headline":"")}</strong>
              <p style={{marginBlock:space*2}}>{body||(!headline?"Your opening paragraph will appear here.":"")}</p>
              {cta&&<b style={{background:accent,color:luminance>.179?"black":"white",padding:space+6}}>
                {destinationIndex>=0?<button style={{color:"inherit",overflowWrap:"anywhere"}} onClick={()=>{openPage(destinationIndex);jump("site-preview")}}>{cta}</button>:cta}
              </b>}
            </div>
            {layout!=="Text only"&&<Print index={current.art}/>}
          </div>
          {page.artNote&&<p className="art-direction"><b>Artwork</b>　{page.artNote}</p>}
          <PageBody rows={page.sections} art={current.art}/>
          </div></div>
          <div className="brief-row"><button className="plain" onClick={()=>{expand(false);jump("page-editor")}}>↑ Edit pages</button>
          <button className="plain" onClick={()=>jump("design-file")}>Export brief ↓</button></div>
          <p className="brief-caption">Illustrations show where artwork could go. The brief includes your text and layout choices.</p>
          <button className="plain" disabled={!ready} onClick={()=>{s.setTemplate(markdown);s.go("brief")}}>Open Markdown in prompt editor →</button>
        </div>
      </section>
    </div>
    <div id="design-file" role="status">{ready?"Ready to export all pages":!principles.trim()?"Add UI design principles to continue.":duplicate?"Give each page a different name.":!missing?.name.trim()?"Give each page a name.":!missing.headline.trim()&&!missing.body.trim()?"Add a headline or body text to "+missing.name+".":"Finish the empty sections on "+missing.name+"."}</div>
    <div className="toolbar">
      <button className="button" disabled={!ready||!!s.busy} onClick={()=>{
        if(new Blob([markdown]).size>128000)return s.setError("This brief exceeds the 128 KB skill attachment limit. Export it below or shorten the text.");
        if((s.answers.task||s.attachment)&&!confirm("Replace the current builder task and attached file with this design brief?"))return;
        s.attach({kind:"designBrief",text:markdown});
        s.setAnswers({...s.answers,goal:"Web design",task:"Implement the "+pages.length+"-page site in the attached design brief."+(goal?" Visitor goal: "+goal:""),
          audience,workflow:"Read the attached brief. Map the pages and links, define shared styles, then implement the sections in order. Preserve the supplied text and mark missing assets.",
          output:"Responsive pages with shared components and a short verification report",
          checks:[...checks,"Check every navigation link, exact copy and widths of 320, 774 and 1440 pixels."].join(". ")});
        s.go("build")
      }}>Build a skill from this brief →</button>
      <span>Give the ZIP to your coding agent to implement the site. Use JSON to reopen this draft or Markdown to share it with a developer.</span>
    </div>
    <DocumentExport name="design-brief" data={data} markdown={markdown} ready={ready}/>
    </div>
  </>
}
