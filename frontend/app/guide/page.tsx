import {readFileSync} from "node:fs";
import {join} from "node:path";
import {Logo} from "../../components/Identity";
import {brand} from "../../config/brand";
import "./guide.css";

export const metadata={title:"Guide · "+brand.name};

const tools=[["library","Browse skills"],["scan","Scan a skill"],["reports","Phishing reports"],["build","Create a skill"],
  ["design","Plan a website"],["prompts","Try templates"],["test","Compare answers"],["settings","Manage access"]];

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
  return <main className="handbook">
    <div className="guide-top"><Logo/><a href="/library">Library</a><a href={brand.repository+"#readme"} target="_blank" rel="noreferrer">Docs ↗</a></div>
    <div className="guide-cover"><small>FIELD GUIDE　 /　01–06</small>
      <h1>From idea<br/>to skill.</h1>
      <p>Start with a file you want to check or a task you want to automate.</p>
      <div><a href="/scan">Check a file ↗</a><a href="/build">Start a build ↗</a></div>
    </div>
    <div className="jump-index">{chapters.map(({title},i)=><a key={title} href={"#chapter-"+i}>{i+1} · {title}</a>)}</div>
    <div className="reading">
      <aside><b>In this guide</b>{chapters.map(({title},i)=>
        <a href={"#chapter-"+i} key={title}>0{i+1}　{title}</a>)}
        <a download="workshop.md" href={"data:text/markdown;charset=utf-8,"+encodeURIComponent(raw)}>Download guide ↓</a>
      </aside>
      <div>{chapters.map(({title,blocks},i)=>
        <section key={title} id={"chapter-"+i}><small>CHAPTER　0{i+1}</small><h2>{title}</h2>
          {blocks.map(block)}
          <a className="button" href={"/"+tools[i][0]}>{tools[i][1]} →</a>
        </section>)}</div>
    </div>
  </main>;
}
