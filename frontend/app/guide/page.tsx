import {readFileSync} from "node:fs";
import {join} from "node:path";
import {Logo} from "../../components/Identity";
import {brand} from "../../config/brand";
import "./guide.css";

export const metadata={title:"Guide · "+brand.name};

const diagrams=[
  [["Search index","Saved catalog"],["Find matches","Ranked in this tab"],["Find online","Public providers"]],
  [["0–29","Read before use"],["30–69","Review and confirm"],["70–100","Build blocked"]],
  [["01 · Draft","Task and boundaries"],["02 · Import","Optional sources"],["03 · Review","Select passages"],["04 · Result","Scan and export ZIP"]],
  [["Brief","Set design rules"],["Skill","Package the brief"],["Test","Compare 3 scenarios"]],
  [["Input","Bakery menu"],["Output","Editable blocks"],["Check","375, 774, 1440 px"]],
  [["Public","Demo and guide"],["Member","Tools and saved skills"],["Owner","Invites and publishing"]]
];
const tools=[["library","Browse skills"],["scan","Scan a skill"],["build","Create a skill"],
  ["prompts","Try templates"],["build","Build the example"],["account","Manage access"]];

function block(text:string,i:number){
  if(text.startsWith("|")){
    const [heading,,...rows]=text.split("\n").map(line=>line.split("|").slice(1,-1));
    return <table key={i}><thead><tr>{heading.map(cell=><th key={cell}>{cell}</th>)}</tr></thead>
      <tbody>{rows.map(row=><tr key={row[0]}>{row.map((cell,n)=><td key={n}>{cell}</td>)}</tr>)}</tbody></table>
  }
  if(text.startsWith("> "))return <blockquote key={i}>{text.slice(2)}</blockquote>;
  if(text.startsWith("- ")||text.startsWith("1. ")){
    const List=text.startsWith("- ")?"ul":"ol";
    return <List key={i}>{text.split("\n").map(line=><li key={line}>{line.replace(/^(-|\d+\.) /,"")}</li>)}</List>
  }
  return <p key={i}>{text.split(/(\[[^\]]+\]\([^)]+\))/).map((part,n)=>{
    const link=part.match(/^\[([^\]]+)\]\(\.\.\/\.\.\/docs\/([\w.#-]+)\)$/);
    return link?<a key={n} href={brand.repository+"/blob/main/docs/"+link[2]}>{link[1]}</a>:part
  })}</p>;
}

export default function Guide(){
  const raw=readFileSync(join(process.cwd(),"config","workshop.md"),"utf8").replaceAll("\r","");
  const chapters=raw.split("\n## ").slice(1).map(section=>{
    const [title,...body]=section.trim().split("\n");
    return {title,blocks:body.join("\n").trim().split("\n\n")};
  });
  return <main id="guide-start" className="handbook">
    <div className="guide-top"><Logo/><a className="member-link" href="/dashboard">Dashboard</a><a className="preview-login" href="/login">Sign in</a><a href={brand.repository+"#readme"} target="_blank" rel="noreferrer">Docs ↗</a></div>
    <div className="guide-cover"><small>FIELD GUIDE　 /　01–06</small>
      <h1>From idea<br/>to skill.</h1>
      <p>Learn how to find a skill, check its instructions and build your own. Read freely. Sign in to use the tools.</p>
      <div><a href="/scan">Check a file ↗</a><a href="/build">Start a build ↗</a></div>
    </div>
    <div className="guide-stats">{[["5","skills per selection"],["40","files per scan"],["3","test scenarios"],["249","report locations"]].map(([n,label])=><div key={label}><b>{n}</b>{label}</div>)}</div>
    <div className="jump-index">{chapters.map(({title},i)=><a key={title} href={"#chapter-"+i}>{i+1} · {title}</a>)}</div>
    <div className="reading">
      <aside><b>In this guide</b>{chapters.map(({title},i)=>
        <a href={"#chapter-"+i} key={title}>0{i+1}　{title}</a>)}
        <a download="workshop.md" href={"data:text/markdown;charset=utf-8,"+encodeURIComponent(raw)}>Download guide ↓</a>
      </aside>
      <div>{chapters.map(({title,blocks},i)=>
        <section key={title} id={"chapter-"+i}><small>CHAPTER　0{i+1}</small><h2>{title}</h2>
          <figure className="guide-figure" data-count={diagrams[i].length} aria-label={title}>{diagrams[i].map(([step,info])=>
            <div key={step}><b>{step}</b>{info}</div>)}</figure>
          {blocks.map(block)}
          <a className="button" href={"/"+tools[i][0]}>{tools[i][1]} →</a>
        </section>)}</div>
    </div>
    <footer className="guide-top"><a className="preview-login" href="/login">Sign in</a><a className="member-link" href="/dashboard">Dashboard</a><a className="member-link" href="/account">Account</a><a href="#guide-start">Back to top ↑</a></footer>
  </main>;
}
