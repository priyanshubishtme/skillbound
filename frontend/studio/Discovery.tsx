import {useState,useEffect} from "react";
import {Book,Props} from "./state";
import {saveDocument} from "./DocumentExport";

export function openOnline(query:string){
  window.open("/library#online="+encodeURIComponent(query.trim()),"_blank","noopener")
}

export function QuickSearch({s}:Props){
  const [term,change]=useState("");
  const query=term.trim();
  const invalid=/[^a-zA-Z0-9 +.#_-]/.test(query);
  function go(online:boolean){
    if(s.busy||invalid||query.length<2)return;
    if(online)return openOnline(query);
    s.setDirectoryIntent({query,category:"",online});
    s.go("library")
  }
  return <form className="quick-find" onSubmit={e=>{e.preventDefault();go(false)}}>
    <div><b>Search by keyword</b><span>Or answer the questions below.</span></div>
    <input type="search" aria-label="Skill keywords" aria-describedby="search-note" aria-invalid={invalid} maxLength={72} placeholder="Try WordPress or market research"
      onChange={e=>change(e.target.value)} value={term}/>
    <button className="chip" disabled={!!s.busy||invalid||query.length<2}>Search index</button>
    <button className="button" type="button" disabled={!!s.busy||invalid||query.length<2} onClick={()=>go(true)}>Find online ↗</button>
    <small id="search-note" role="status">{invalid?"Use English letters, numbers, spaces or + . # _ -":query.length===1?"Enter at least two characters.":"Search index uses saved skills. Find online shares only these keywords with public providers and opens results in a new tab."}</small>
  </form>
}

export function overlap(book:Book,q:string){
  const tokens=[...new Set(q.toLowerCase().match(/[a-z0-9]+/g)||[])];
  const words=[book.name,book.description,book.category,book.source].join(" ").toLowerCase();
  const hits=tokens.filter(t=>words.includes(t));
  return tokens.length?Math.round(100*hits.length/tokens.length):null
}

export function useRatings(){
  const [ratings,set]=useState<Record<string,number>>({});
  const [warning,warn]=useState("");
  const key="skillbound.local.ratings.v1";
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(key)||"{}");
      if(saved&&typeof saved==="object")set(Object.fromEntries(Object.entries(saved)
         .filter((pair):pair is [string,number]=>typeof pair[1]==="number"&&pair[1]>=1&&pair[1]<=5)))
    }catch{warn("Ratings are available only in this tab.")}
  },[]);
  function rate(id:string,n:number){
    const next={...ratings};
    if(n)next[id]=n;else delete next[id];
    set(next);
    try{localStorage.setItem(key,JSON.stringify(next))}catch{warn("Rating saved in memory only.")}
  }
  function controls(book:Book){
    const rating=ratings[book.id]||0;
    return <div className="rate-row">
      <span>Your rating</span>
      <div role="group" aria-label="Personal rating">
        {[1,2,3,4,5].map(n=><button key={n} aria-label={"Rate "+n+" of 5"} aria-pressed={rating===n}
          onClick={()=>rate(book.id,n)}>{n<=rating?"★":"☆"}</button>)}
      </div>
      {rating>0&&<button className="plain" onClick={()=>rate(book.id,0)}>Clear rating</button>}
      <small>{warning||"Stored in this browser • independent of risk"}</small>
    </div>
  }
  function download(books:Book[],q:string){
    const items=books.map(book=>{
      const {id,name,source,category,url,route,license,hash,description}=book;
      return {id,name,source,category,url,route,license,hash,description,
        keywordCoverage:overlap(book,q),personalRating:ratings[id]||null}
    });
    saveDocument("skill-collection.json",JSON.stringify({items},null,2),"application/json")
  }
  const [book,prompt]=useState<Book>();
  useEffect(()=>{
    function ask(event:Event){prompt((event as CustomEvent<Book>).detail)}
    window.addEventListener("skill-download",ask);
    return ()=>window.removeEventListener("skill-download",ask)
  },[]);
  const popup=book&&<dialog className="paper book-preview" aria-label="Rate downloaded skill"
    ref={node=>{if(node&&!node.open)node.showModal()}} onClose={()=>prompt(undefined)}>
    <small>DOWNLOAD STARTED</small><h3>{book.name}</h3>
    {controls(book)}
    <form method="dialog"><button className="chip">{ratings[book.id]?"Done":"Skip rating"}</button></form>
  </dialog>
  return {popup,download}
}
