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
import "./navigation.css";
import { Logo } from "../components/Identity";
import { Brief } from "../components/Brief";

const Reports=dynamic(()=>import("./FlightMap"),{loading:()=> <p role="status">Loading reports…</p>});


const views={account:Settings,dashboard:Dashboard,reports:Reports,research:Research,design:Design,brief:Brief,find:Find, library:Library, scan:Safety, build:Build, test:Testing, prompts:Prompts, settings:Settings};

export function Studio({initial="find"}:{initial?:Page}){
  const nav=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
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
  useEffect(()=>{
    if(!menu)return;
    function dismiss(e:Event){if(!nav.current?.contains(e.target as Node))toggle(false)}
    function escape(e:KeyboardEvent){if(e.key==="Escape"){toggle(false);trigger.current?.focus()}}
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("focusin",dismiss);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("pointerdown",dismiss);
      document.removeEventListener("focusin",dismiss);
      document.removeEventListener("keydown",escape)
    }
  },[menu]);
  const state=useStudio();
  const [offline,fail]=useState(false);
  const [attempt,retry]=useState(0);
  function go(target:Page){
    show(target);
    state.setError("");
    if(location.pathname!=="/"+target) history.pushState({fromTool:page},"","/"+target);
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
  const needsShelf=visited.some(name=>["find","library","build"].includes(name));
  useEffect(()=>{
    if(needsShelf)api<Book[]>("library").then(rows=>state.setBooks(old=>
      [...rows,...old.filter(row=>row.id.startsWith("remote-"))]
    )).catch(()=>fail(true));
  },[needsShelf,state.setBooks,attempt]);
  useEffect(()=>{
    if(!state.key)return;
    const timer=window.setTimeout(()=>state.setKey(""),15*60*1000);
    return ()=>window.clearTimeout(timer);
  },[state.key,state.setKey]);
  const {popup,download}=useRatings();
  const s={...state,go,page,download};
  function link(target:Page){
    return <a key={target} href={"/"+target} aria-current={page===target?"page":undefined}
      onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();go(target)}}}>{toolNames[target]}</a>
  }
  return <section data-page={page} className="studio" id="studio" aria-label="Skill workspace">{popup}
    <div className="tool-bar" ref={nav}>
      <Logo dashboard={()=>go("dashboard")}/>
      <div className="tabs" role="navigation" aria-label="Workspace">
        {link("dashboard")}
        <div className="primary-tools">{pages.slice(0,5).map(link)}</div>
        <div className="menu-anchor"><button ref={trigger} className="tool-menu" aria-controls="tool-links" aria-expanded={menu} onClick={()=>toggle(!menu)}>
          {menu?"Close ×":"All tools ☰"}</button>
        <div id="tool-links" hidden={!menu}>
          <div className="mobile-links">{pages.slice(0,5).map(link)}</div>
          <div>{pages.slice(5,9).map(link)}</div>
          <div>{link("reports")}{link("settings")}<span className="small-account">{link("account")}</span><a href="/guide" target="_blank" rel="noopener">Guide ↗</a></div>
        </div>
        </div>
      </div>
      <a className="account-nav" aria-current={page==="account"?"page":undefined} href="/account" onClick={e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();go("account")}}}>Account</a>
    </div>
    <div className="page-line">
      {page!=="dashboard"&&<button className="back-tool" aria-label="← Back" onClick={()=>page==="find"?go("dashboard"):history.state?.fromTool?history.back():go("dashboard")}>←</button>}
      <h1 ref={heading} tabIndex={-1}>{toolHeading(page)}</h1>
    </div>
    {offline&&<p role="alert">Couldn’t load the shelf. <button className="plain" onClick={()=>{fail(false);retry(n=>n+1)}}>Retry</button></p>}
    {(s.error||s.busy)&&<div className="notice-stack">
      {s.error&&<div role="alert">{s.error}<button aria-label="Dismiss error" onClick={()=>s.setError("")}>×</button></div>}
      {s.busy&&<div role="status"><i aria-hidden="true"/>{s.busy}</div>}
    </div>}
    {pages.map(target=>{
      const View=views[target];
      return <div key={target+(target==="test"?s.result?.ticket:"")} className="tool-panel" hidden={target!==page}>
        {(target==="settings"||target==="account"?page===target:visited.includes(target)) && <View key={target==="brief"?s.template:target} s={s}/>}
      </div>;
    })}
    <footer className="tool-end"><button onClick={()=>go("dashboard")}>Dashboard</button><a href="/guide" target="_blank" rel="noopener">Guide ↗</a><button onClick={()=>{window.scrollTo(0,0);trigger.current?.focus({preventScroll:true})}}>Back to top ↑</button></footer>
    <nav className="phone-nav" aria-label="Quick access">{(["dashboard","find","library","scan","build"] as Page[]).map(p=><a key={p} href={"/"+p} aria-current={p===page?"page":undefined} onClick={e=>{e.preventDefault();go(p)}}>{p==="dashboard"?"Home":p==="find"?"Find":toolNames[p]}</a>)}</nav>
  </section>;
}
