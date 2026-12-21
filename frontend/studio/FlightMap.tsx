import {useState} from "react";
import "./flight.css";
import type {Scan} from "./state";

// Kaspersky 2024, top 10 countries by share of users encountering phishing.
const rates=[
  ["Peru",19.06,264,277],["Greece",18.21,505,128],
  ["Vietnam",17.53,721,202],["Madagascar",17.17,567,307],
  ["Ecuador",16.90,254,252],["Lesotho",16.87,521,339],
  ["Somalia",16.70,571,232],["Brunei",16.55,736,234],
  ["Tunisia",16.51,474,145],["Kenya",16.38,544,248]
] as const;

export function FlightMap({scans}:{scans:Scan[]}){
  const totals=[scans.length,scans.reduce((n,r)=>n+r.report.files,0),scans.reduce((n,r)=>n+r.report.count,0)];
  const [index,select]=useState(0);
  const [country,rate]=rates[index];
  return <div className="flight">
    <div className="flight-head"><b>Phishing encounters</b><small>2024 · TOP 10</small></div>
    <div className="ocean">
      <svg viewBox="0 0 900 430" aria-hidden="true">
        <image href="/earth.svg" width="900" height="430"/>
        <image href="/india.svg" width="900" height="430" style={{filter:"grayscale(1)"}}/>
        {rates.map(([name,,x,y],i)=><g key={name} transform={"translate("+x+" "+y+")"}
          onClick={()=>select(i)} style={{cursor:"pointer"}}>
          <circle r="16" fill="transparent"/>
          {index===i&&<circle r="16" className="beacon" fill="#e67939" opacity=".6" pointerEvents="none"/>}
          <circle r={index===i?10:7} fill={index===i?"#ffb33e":"#0b4948"} stroke="white" strokeWidth="2"/>
        </g>)}
      </svg>
    </div>
    <div className="phishing">
      <label>Explore a country<select value={index} onChange={e=>select(+e.target.value)}>
        {rates.map(([name],i)=><option key={name} value={i}>{name}</option>)}
      </select></label>
      <output aria-live="polite"><strong>{rate.toFixed(2)}%</strong> in {country}</output>
    </div>
    <p>Share of Kaspersky users who encountered phishing in each country. Tap a dot or choose a country. Only the ten highest shares are shown. Other areas have no figure here.</p>
    <p><a href="https://securelist.com/spam-and-phishing-report-2024/115536/" target="_blank" rel="noreferrer">Kaspersky 2024 report ↗</a> · These figures don’t identify scam origins or affect the skill score.</p>
    <div className="flight-head"><b>Your scan activity</b><small>THIS TAB</small></div>
    <div className="waypoints">
      {["Skills","Files","Findings"].map((label,i)=><div className="stat" key={label}>
        <b>{totals[i]}</b>{label}
      </div>)}
    </div>
  </div>
}
