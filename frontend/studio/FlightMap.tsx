import {useEffect,useRef,useState} from "react";
import "./flight.css";
import type {Props} from "./state";

import coords from "../config/coordinates.json";

import world from "../config/world-report.json";
import regions from "../config/regions.json";

// Keep server and browser labels identical across ICU versions.
type Country=keyof typeof coords;
const name=(code:Country)=>regions[code];
const codes=Object.keys(regions) as Country[];
function listCountries(filter:string){
  const term=filter.trim().toLowerCase();
  return codes.filter(c=>name(c).toLowerCase().includes(term)||c.toLowerCase()===term)
    .sort((a,b)=>Number(b.toLowerCase()===term)-Number(a.toLowerCase()===term)||name(a).localeCompare(name(b)))
}
const reports:Record<number,Partial<Record<Country,number>>>={
  2025:{PE:17.46,BD:16.98,MW:16.65,TN:16.19,CO:15.67,BR:15.48,EC:15.27,MG:15.23,KE:15.23,VN:15.05},
  2024:{PE:19.06,GR:18.21,VN:17.53,MG:17.17,EC:16.90,LS:16.87,SO:16.70,BN:16.55,TN:16.51,KE:16.38}
};
const source=(year:number)=>year===2025?"https://securelist.com/spam-and-phishing-report-2025/118785/":"https://securelist.com/spam-and-phishing-report-2024/115536/";
function point(code:Country){
  const [lon,lat]=coords[code];
  return [450+lon*2.5,Math.min(424,Math.max(8,247-lat*3.06))]
}
const tiers=["","Role-modelling","Advancing","Establishing","Evolving","Building"];
const suffix=(c:Country)=>c==="GB"?".uk":"."+c.toLowerCase();
const formatted=(n:number)=>n.toLocaleString("en-US");
const layers=[
  {title:"Blocklist",date:"21 Dec 2026",source:"Phishing Army",url:"https://phishing.army/",
    note:"Distinct hostnames in one blocklist, grouped by country-code ending. Zero means no matches in this snapshot. Anyone may use an ending from abroad."},
  {title:"Readiness",date:"2024",source:"ITU Global Cybersecurity Index",url:"https://www.itu.int/dms_pub/itu-d/opb/hdb/D-HDB-GCI.01-2024-PDF-E.pdf#page=33",
    note:"National cybersecurity commitments across five pillars. Tier 1 is the most advanced. This index does not measure phishing prevalence."},
  {title:"Attacks",date:"May 2025 – Apr 2026",source:"Interisle",url:"https://www.cybercrimeinfocenter.org/phishing-activity-in-tlds-may-april-2026",
    note:"Phishing attacks by domain ending. The study includes endings with at least 30,000 managed domains and 25 phishing domains."},
  ...[2025,2024].map(y=>({title:String(y),date:"Encounter rate · "+y,source:"Kaspersky",url:source(y),
    note:"Share of Kaspersky users who encountered phishing. Only the ten highest country rates are published for this year."}))
];
function measure(c:Country,i:number){
  return i<3?world[c][i]:reports[i===3?2025:2024][c]
}
function label(c:Country,i:number){
  const n=measure(c,i);
  if(n==null)return i===0?"No matching ending":"Unpublished";
  if(i===0)return formatted(n)+" listed · "+suffix(c);
  if(i===1)return "Tier "+n+" · "+tiers[n];
  if(i===2)return formatted(n)+" attacks · "+suffix(c);
  return n.toFixed(2)+"%";
}
function marker(c:Country,i:number){
  const n=measure(c,i);
  if(n==null)return "#b5b2a4";
  if(i===1)return ["","#104d4c","#287a78","#668e87","#9c782d","#b45a33"][n];
  if(n===0)return "#809895";
  return n>=(i===0?50:i===2?1000:17)?"#b54929":"#125958";
}

const measures=["Listed hostnames","Cybersecurity readiness","Phishing attacks","User encounters · 2025","User encounters · 2024"];

export default function Reports({s}:Props){
  const compare=useRef<HTMLDetailsElement>(null);
  const [filter,narrow]=useState("");
  const [country,select]=useState<Country>("IN");
  const [layer,choose]=useState(0);
  const [offset,turn]=useState(0);
  const [query,search]=useState("");
  useEffect(()=>{
    if(s.page!=="reports")return;
    const params=new URLSearchParams(location.search);
    const code=params.get("country")?.toUpperCase();
    const index=layers.findIndex(m=>m.title.toLowerCase()===params.get("measure"));
    if(code&&codes.includes(code as Country))select(code as Country);
    if(index>=0)choose(index);
  },[s.page]);
  function change(code:Country,i:number){
    select(code);choose(i);turn(0);
    history.replaceState(history.state,"","/reports?country="+code+"&measure="+layers[i].title.toLowerCase());
  }
  const [x,y]=point(country);
  const active=layers[layer];
  const rows=codes.filter(c=>measure(c,layer)!=null);
  const order=(a:Country,b:Country)=>layer===1?(measure(a,layer)??99)-(measure(b,layer)??99):
    (measure(b,layer)??-1)-(measure(a,layer)??-1);
  const list=[...codes].sort(order).filter(c=>(name(c)+" "+c+" "+suffix(c)).toLowerCase().includes(query.trim().toLowerCase()));
  const [,,attacks,domains,managed]=world[country];
  const high=layer===0?50:layer===2?1000:17;
  return <div className="report-page">
    <div className="toolbar">
      <button className="chip" onClick={()=>s.go("scan")}>← Scan a skill</button>
      <button className="chip" onClick={()=>{
        if(compare.current){
          compare.current.open=true;
          compare.current.scrollIntoView({block:"start"});
          compare.current.querySelector("input")?.focus({preventScroll:true});
        }
      }}>Compare locations ↓</button>
      <button className="plain" onClick={()=>document.getElementById("country-sources")?.scrollIntoView()}>Sources and figures ↓</button>
    </div>
    <p>Pick a measure, then choose a location. Compare locations ranks the same measure across the dataset. Unpublished means the source gave no figure.</p>
    <div className="flight">
    <div className="flight-head"><b>{measures[layer]}</b>
      <a className="report-download" download href="/world-report.csv">CSV · 249 locations ↓</a></div>
    <div className="flight-head layers" role="group" aria-label="Choose a measure">
      {layers.map((m,i)=><button key={i} aria-pressed={layer===i} onClick={()=>change(country,i)}>{i>2?"Encounters "+m.title:m.title}</button>)}
    </div>
    <div className="country-picker">
      <label>Find a location<input type="search" value={filter} placeholder="Name or country code" onChange={e=>narrow(e.target.value)}/></label>
      {filter.trim()&&<div className="toolbar">
        {listCountries(filter).slice(0,6).map(c=><button key={c} className="chip" onClick={()=>{change(c,layer);narrow("")}}>{name(c)}</button>)}
        {!listCountries(filter).length&&<span role="status">No matching locations. Try a two-letter code.</span>}
      </div>}
    </div>
    <div className="phishing">
      <label>Explore a country<select value={country} onChange={e=>change(e.target.value as Country,layer)}>
        {[...codes].sort((a,b)=>name(a).localeCompare(name(b))).map(c=><option key={c} value={c}>{name(c)}</option>)}
      </select></label>
      <output aria-live="polite"><strong>{label(country,layer)}</strong>{layer>2?" in ":""}<span>{name(country)}</span></output>
    </div>
    <p><a href={active.url} target="_blank" rel="noreferrer">{active.source} ↗</a> · <b>{active.date} · {rows.length} locations with data</b><br/>{active.note}</p>
    <div className="ocean">
      <svg viewBox="0 0 900 430" aria-hidden="true">
        <image href="/earth.svg" width="900" height="430"/>
        <image href="/india.svg" width="900" height="430"/>
        {codes.filter(c=>measure(c,layer)==null).map(c=>{
          const [cx,cy]=point(c);
          return <circle key={c} cx={cx} cy={cy} r="3" fill="#b5b2a4" onClick={()=>change(c,layer)} cursor="pointer"><title>{name(c)}</title></circle>
        })}
        {rows.slice().sort(order).map(c=>{
          const [cx,cy]=point(c);
          return <g key={c} transform={"translate("+cx+" "+cy+")"} onClick={()=>change(c,layer)} cursor="pointer">
            <title>{name(c)+" · "+label(c,layer)}</title>
            <circle r={layer>2?10:6} fill="transparent"/>
            <circle r={layer>2?7:4.8} fill={marker(c,layer)} stroke="white" strokeWidth="1.2"/>
          </g>
        })}
        <circle cx={x} cy={y} r="10" fill="#ffba2e" stroke="#352609" strokeWidth="2.5" pointerEvents="none"/>
      </svg>
      <div className="scale">
        <span>🟡 Selected</span>
        {layer===1?tiers.slice(1).map((_,i)=><span key={i}><i style={{background:marker(rows.find(c=>measure(c,1)===i+1)!,1)}}/>Tier {i+1}</span>):<>
          {layer===0&&<span><i style={{background:"#809895"}}/>Zero</span>}
          <span><i style={{background:"#125958"}}/>{layer===0?"1–49":layer===2?"Under 1,000":"Under 17%"}</span>
          <span><i style={{background:"#b54929"}}/>{formatted(high)}{layer>2?"%":""}+</span>
        </>}
        <span><i style={{background:"#b5b2a4"}}/>No data</span>
      </div>
    </div>
    <section className="country-report" id="country-sources">
      <h3>{name(country)} · All measures</h3>
      <dl>{layers.map((m,i)=><div key={i}>
        <dt><b>{measures[i]}</b><br/><a href={m.url} target="_blank" rel="noreferrer">{m.source} ↗</a> · {m.date}</dt>
        <dd>{label(country,i)}</dd>
        {i===2&&attacks!=null&&<dd>{formatted(domains!)} phishing domains among {formatted(managed!)} managed</dd>}
      </div>)}</dl>
    </section>
    <details className="country-list" ref={compare}><summary>Compare locations · {measures[layer]}</summary>
      <input type="search" aria-label="Filter report" value={query} onChange={e=>{search(e.target.value);turn(0)}} placeholder="Country, territory or ending"/>
      <div className="actions">
        <button className="chip" disabled={!offset} onClick={()=>turn(offset-8)}>← Previous</button>
        <b>{list.length?offset+1:0}–{Math.min(offset+8,list.length)} of {list.length}</b>
        <button className="chip" disabled={offset+8>=list.length} onClick={()=>turn(offset+8)}>Next →</button>
      </div>
      <div>{list.slice(offset,offset+8).map(c=><button key={c} className="line" aria-pressed={country===c} onClick={e=>{change(c,layer);e.currentTarget.closest(".flight")?.querySelector(".phishing")?.scrollIntoView({block:"center"})}}>
        {name(c)} <b>{label(c,layer)}</b></button>)}
        {!list.length&&<p>No matching locations.</p>}</div>
    </details>
    <p>Markers show approximate country centers. Domain endings do not locate victims or attackers. These reports do not affect your scan score. <a href="https://data.iana.org/TLD/" target="_blank" rel="noreferrer">IANA root zone ↗</a></p>
    </div>

  </div>
}
