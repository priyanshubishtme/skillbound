import {useState} from "react";
import "./flight.css";
import type {Scan} from "./state";
import coords from "../config/coordinates.json";

type Country=keyof typeof coords;
const names=new Intl.DisplayNames(["en"],{type:"region"});
const name=(code:Country)=>names.of(code)||code;
const codes=(Object.keys(coords) as Country[]).sort((a,b)=>name(a).localeCompare(name(b),"en"));
const reports:Record<number,Partial<Record<Country,number>>>={
  2025:{PE:17.46,BD:16.98,MW:16.65,TN:16.19,CO:15.67,BR:15.48,EC:15.27,MG:15.23,KE:15.23,VN:15.05},
  2024:{PE:19.06,GR:18.21,VN:17.53,MG:17.17,EC:16.90,LS:16.87,SO:16.70,BN:16.55,TN:16.51,KE:16.38}
};
const source=(year:number)=>year===2025?"https://securelist.com/spam-and-phishing-report-2025/118785/":"https://securelist.com/spam-and-phishing-report-2024/115536/";
function point(code:Country){
  const [lon,lat]=coords[code];
  return [450+lon*2.5,Math.min(424,Math.max(8,247-lat*3.06))]
}
const csv=["ISO,Country or territory,2025 encounter percent,2024 encounter percent,2025 source,2024 source",
  ...codes.map(c=>[c,'"'+name(c)+'"',reports[2025][c]??"Unpublished",reports[2024][c]??"Unpublished",source(2025),source(2024)].join(","))
].join("\r\n");

export function FlightMap({scans}:{scans:Scan[]}){
  const totals=[scans.length,scans.reduce((n,r)=>n+r.report.files,0),scans.reduce((n,r)=>n+r.report.count,0)];
  const [country,select]=useState<Country>("PE");
  const [year,switchYear]=useState(2025);
  const data=reports[year];
  const top=Object.keys(data) as Country[];
  const [x,y]=point(country);
  const rate=data[country];
  const other=year===2025?2024:2025;
  return <div className="flight">
    <div className="flight-head"><b>Phishing encounters</b>
      <div>{[2025,2024].map(n=><button key={n} aria-pressed={year===n} onClick={()=>switchYear(n)}>{n}</button>)}</div>
    </div>
    <div className="phishing">
      <label>Explore a country<select value={country} onChange={e=>select(e.target.value as Country)}>
        {codes.map(c=><option key={c} value={c}>{name(c)}</option>)}
      </select></label>
      <output aria-live="polite"><strong>{rate?rate.toFixed(2)+"%":"Unpublished"}</strong> in {name(country)}</output>
    </div>
    <div className="ocean">
      <svg viewBox="0 0 900 430" aria-hidden="true">
        <image href="/earth.svg" width="900" height="430"/>
        <image href="/india.svg" width="900" height="430"/>
        {codes.filter(c=>!data[c]).map(c=>{
          const [cx,cy]=point(c);
          return <circle key={c} cx={cx} cy={cy} r="3" fill="#766f58" onClick={()=>select(c)} cursor="pointer"><title>{name(c)}</title></circle>
        })}
        {top.map(c=>{
          const [cx,cy]=point(c);
          return <g key={c} transform={"translate("+cx+" "+cy+")"} onClick={()=>select(c)} cursor="pointer">
            <title>{name(c)+" · "+data[c]+"%"}</title>
            <circle r="11" fill="transparent"/>
            <circle r="7" fill="#0b4948" stroke="white" strokeWidth="2"/>
          </g>
        })}
        <circle cx={x} cy={y} r="12" fill="#ffba2e" stroke="#352609" strokeWidth="3" pointerEvents="none"/>
      </svg>
    </div>
    <p>🟡 Selected　 🟢 Published　 • Unpublished</p>
    <p>{name(country)} in {other} · {reports[other][country]?.toFixed(2)?reports[other][country]+"%":"Unpublished"}.
      {" "}Kaspersky reports the share of its users encountering phishing in the ten highest countries. A missing rate is unknown. It does not mean zero.</p>
    <details style={{margin:"0 18px"}}><summary>See all published rates · {year}</summary>
      {top.map(c=><button key={c} className="line" onClick={()=>select(c)}>{name(c)} <b>{data[c]?.toFixed(2)}%</b></button>)}
    </details>
    <p><a href={source(year)} target="_blank" rel="noreferrer">Kaspersky {year} ↗</a> · <a download="phishing-encounters.csv" href={"data:text/csv;charset=utf-8,"+encodeURIComponent(csv)}>Download {codes.length} locations ↓</a></p>
    <p>Approximate locations. These figures neither locate attackers nor affect a file’s risk score.</p>
    <div className="flight-head"><b>Your scan activity</b><small>THIS TAB</small></div>
    <div className="waypoints">
      {["Skills","Files","Findings"].map((label,i)=><div className="stat" key={label}>
        <b>{totals[i]}</b>{label}
      </div>)}
    </div>
  </div>
}
