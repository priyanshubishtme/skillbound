"use client";

import { useEffect, useState } from "react";
import { api, Book, Page, pages, useStudio } from "./state";
import { Find } from "./Find";
import { Library } from "./Library";
import { Safety } from "./Safety";
import { Build } from "./Build";
import { Prompts, Settings, Testing } from "./Extras";
import "../components/brief.css";
import "./studio.css";
import "./shelf.css";

const views={find:Find, library:Library, scan:Safety, build:Build, test:Testing, prompts:Prompts, settings:Settings};

export function Studio({initial="find"}:{initial?:Page}){
  const [page,show]=useState<Page>(initial);
  const state=useStudio();
  const [offline,fail]=useState(false);
  function go(target:Page){
    show(target);
    state.setError("");
    if(location.pathname!=="/"+target) history.pushState(null,"","/"+target);
    document.getElementById("studio")?.scrollIntoView({behavior:"instant"});
  }
  useEffect(()=>{
    function sync(){
      const path=location.pathname.slice(1) as Page;
      if(pages.includes(path)) show(path);
      else if(location.hash==="#studio") show("find");
    }
    window.addEventListener("popstate",sync);
    window.addEventListener("hashchange",sync);
    api<Book[]>("library").then(state.setBooks).catch(()=>fail(true));
    return ()=>{
      window.removeEventListener("popstate",sync);
      window.removeEventListener("hashchange",sync);
    };
  },[state.setBooks]);
  const s={...state,go};
  return <section className="studio" id="studio" aria-label="Skill workspace">
    <div className="tabs" role="navigation" aria-label="Workspace">
      {pages.map((target,i)=><a key={target} href={"/"+target} aria-current={page===target?"page":undefined}
        onClick={e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();go(target)}}}>
        {i<5 && <small>0{i+1}</small>} {target}</a>)}
    </div>
    {offline && <p role="alert">Library unavailable. Start the local Python service and refresh.</p>}
    {s.error && <p role="alert">{s.error}</p>}
    {s.busy && <p role="status">{s.busy}</p>}
    {pages.map(target=>{
      const View=views[target];
      return <div key={target+(target==="test"?s.result?.ticket:"")} hidden={target!==page}>
        <View s={s}/>
      </div>;
    })}
  </section>;
}
