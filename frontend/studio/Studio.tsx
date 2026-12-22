"use client";

import dynamic from "next/dynamic";
import {Dashboard} from "./Dashboard";
import {useRatings} from "./Discovery";
import {Research} from "./Research";
import {Design} from "./Design";


import {toolNames,toolHeading} from "./pages";
import {brand} from "../config/brand";
import { useEffect, useLayoutEffect, useState, useRef } from "react";
import { api, Book, Page, pages, useStudio } from "./state";
import { Find } from "./Find";
import { Library } from "./Library";
import { Safety } from "./Safety";
import { Build } from "./Build";
import { Prompts, Settings, Testing } from "./Extras";
import "../components/brief.css";
import "./studio.css";
import "./shelf.css";
import "./atelier.css";
import "./workshop.css";
import "./workspace.css";
import { Logo } from "../components/Identity";
import { Brief } from "../components/Brief";

const Reports=dynamic(()=>import("./FlightMap"),{loading:()=> <p role="status">Loading reports…</p>});

const covers:Record<Page,string>={dashboard:"atlas",reports:"night",research:"atlas",design:"skills-960",find:"atlas", library:"skills-960", scan:"night", build:"agent-960", test:"flight", prompts:"skills-960", brief:"atlas", settings:"night"};

const views={dashboard:Dashboard,reports:Reports,research:Research,design:Design,brief:Brief,find:Find, library:Library, scan:Safety, build:Build, test:Testing, prompts:Prompts, settings:Settings};

export function Studio({initial="find"}:{initial?:Page}){
  const [menu,toggle]=useState(false);
  const [page,setPage]=useState<Page>(initial);
  const heading=useRef<HTMLHeadingElement>(null);
  const [navigation,advance]=useState(0);
  useLayoutEffect(()=>{
    if(!navigation)return;
    document.title=toolHeading(page)+" · "+brand.name;
    heading.current?.focus({preventScroll:true});
    document.getElementById("studio")?.scrollIntoView({behavior:"instant"});
  },[page,navigation]);
  // Mount tools on demand, then keep their drafts across tab and history changes.
  const [visited,remember]=useState<Page[]>([initial]);
  function show(target:Page){
    remember(old=>old.includes(target)?old:[...old,target]);
    toggle(false);
    setPage(target);
    advance(n=>n+1);
  }
  const state=useStudio();
  const [offline,fail]=useState(false);
  function go(target:Page){
    show(target);
    state.setError("");
    if(location.pathname!=="/"+target) history.pushState(null,"","/"+target);
  }
  useEffect(()=>{
    function sync(){
      const path=location.pathname.slice(1) as Page;
      if(pages.includes(path)) show(path);
      else if(location.hash==="#studio") show("find");
    }
    function restore(event:PageTransitionEvent){if(event.persisted) location.reload()}
    window.addEventListener("pageshow",restore);
    window.addEventListener("popstate",sync);
    window.addEventListener("hashchange",sync);

    return ()=>{
      window.removeEventListener("pageshow",restore);
      window.removeEventListener("popstate",sync);
      window.removeEventListener("hashchange",sync);
    };
  },[]);
  const needsShelf=visited.some(name=>["find","library","build","settings"].includes(name));
  useEffect(()=>{
    if(needsShelf)api<Book[]>("library").then(rows=>state.setBooks(old=>
      [...rows,...old.filter(row=>row.id.startsWith("remote-"))]
    )).catch(()=>fail(true));
  },[needsShelf,state.setBooks]);
  useEffect(()=>{
    if(!state.key)return;
    const timer=window.setTimeout(()=>state.setKey(""),15*60*1000);
    return ()=>window.clearTimeout(timer);
  },[state.key,state.setKey]);
  useEffect(()=>{
    const scene=document.querySelector<HTMLElement>(".scene");
    const media=matchMedia("(prefers-reduced-motion: no-preference)");
    if(!scene || !media.matches)return;
    function scroll(){
      const y=Math.max(0,Math.min(1,window.scrollY/430));
      scene?.style.setProperty("--shift",String(y));
    }
    scroll();
    window.addEventListener("scroll",scroll,{passive:true});
    return ()=>window.removeEventListener("scroll",scroll);
  },[page]);
  const {popup,download}=useRatings();
  const s={...state,go,page,download};
  return <section data-page={page} className="studio" id="studio" aria-label="Skill workspace">{popup}
    <div className="studio-head"><Logo/>{page==="dashboard"?<a className="desk-link" href="/">Website ↗</a>:<button className="desk-link" onClick={()=>go("dashboard")}>Dashboard</button>}
      <button className="chip" aria-expanded={menu} onClick={()=>toggle(!menu)}>{menu?"Close ×":"All tools ☰"}</button></div>
    <div data-visible={menu} className="tabs" role="navigation" aria-label="Workspace">
      {pages.filter(p=>p!=="dashboard").map((target,i)=><a key={target} href={"/"+target} aria-current={page===target?"page":undefined}
        onClick={e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();go(target)}}}>
        {i<5 && <small>0{i+1}</small>} {toolNames[target]}</a>)}
    </div>
    {!(["research","prompts"].includes(page))&&<div className="scene" key={page} ><div className="depth-art" style={{backgroundImage:"linear-gradient(90deg,#16130eef,transparent 75%),url(/"+covers[page]+".webp)"}}/>
      <div><a className="guide-link" href="/guide" target="_blank" rel="noopener">Guide ↗</a><small>✦ &nbsp; {pages.indexOf(page)<5?"SKILL WORKSHOP":"STUDIO"}</small>
      <h1 ref={heading} tabIndex={-1}>{toolHeading(page)}</h1></div>
    </div>}
    {["research","prompts"].includes(page)&&<div className="collection-title"><h1 ref={heading} tabIndex={-1}>{toolHeading(page)}</h1><a href="/guide" target="_blank" rel="noopener">Guide ↗</a></div>}
    {offline && <p role="alert">Library unavailable. Start the local Python service and refresh.</p>}
    {s.error && <p role="alert">{s.error}</p>}
    {s.busy && <p role="status">{s.busy}</p>}
    {pages.map(target=>{
      const View=views[target];
      return <div key={target+(target==="test"?s.result?.ticket:"")} hidden={target!==page}>
        {(target==="settings"?page==="settings":visited.includes(target)) && <View key={target==="brief"?s.template:target} s={s}/>}
      </div>;
    })}
  </section>;
}
