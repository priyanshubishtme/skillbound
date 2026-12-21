import {useEffect, useId, useRef, useState} from "react";
import "./flight.css";
import type {Scan} from "./state";

const stops = [
  {x:644,y:207,name:"01",path:"M163 137 Q405 -62 644 207",dx:-32,dy:28},
  {x:782,y:144,name:"02",path:"M644 207 Q700 66 782 144",dx:-29,dy:-59},
  {x:336,y:316,name:"03",path:"M782 144 Q640 430 336 316",dx:-32,dy:22},
];
const countries=["India","Japan","Brazil"];

export function FlightMap({scans}:{scans:Scan[]}){
  const totals=[scans.length,scans.reduce((n,r)=>n+r.report.files,0),scans.reduce((n,r)=>n+r.report.count,0)];
  const marker=useId().replace(/:/g,"");
  const box=useRef<HTMLDivElement>(null);
  const [tour,setTour]=useState(-1);
  const [run,replay]=useState(0);
  const [visible,show]=useState(false);

  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>show(entry.isIntersecting),{threshold:.15});
    observer.observe(box.current!);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    setTour(0);
    const timers=[1,2,-1].map((value,i)=>window.setTimeout(()=>setTour(value),1250*(i+1)));
    return ()=>{timers.forEach(clearTimeout);setTour(-1)};
  },[visible,run]);
  const active=tour<0?0:tour;
  return <div className="flight" ref={box} data-visible={visible}>
    <div className="flight-head">
      <b>Your scan activity</b>
      <button onClick={()=>{replay(run+1)}}>Replay ↻</button>
    </div>
    <div className="ocean">
      <svg viewBox="0 0 900 430" role="img" aria-label="Illustrated flight through India, Japan and Brazil">
        <defs>
          <marker id={marker} viewBox="0 0 12 12" refX="19" refY="6" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0 12 6 0 12 3 6Z" fill="#162d2a"/>
          </marker>
        </defs>
        <image href="/earth.svg" width="900" height="430"/>
        <image href="/india.svg" width="900" height="430"/>
        <circle cx="163" cy="137" r="9" fill="#172e2b"/>
        {stops.map((stop,i)=><path key={stop.name} d={stop.path} className="trail"/>)}
        {stops.map((stop,i)=>active>=i?
          <path key={stop.name} d={stop.path} className={active===i?"leg current":"leg"}
            pathLength="1" markerEnd={"url(#"+marker+")"}/>:null)}
        <g key={run+"-"+active+"-"+visible} className="paper-plane" aria-hidden="true">
          <path d="M-14 -12 19 0 -14 12 -8 0Z" fill="#ffca52" stroke="#132a29" strokeWidth="2"/>
          <path d="M-8 0H10" stroke="#132a29" strokeWidth="2"/>
          <animateMotion path={stops[active].path} dur="1.12s" fill="freeze" rotate="auto"/>
        </g>
        {stops.map(({x,y,name,dx,dy},i)=>
          <g key={name} transform={"translate("+x+" "+y+")"}>
            {active===i && <circle className="beacon" r="23" fill="#f5ac0e" opacity=".55"/>}
            <circle r="10" fill="#ffbe39" stroke="#132a29" strokeWidth="4"/>
            <g transform={"translate("+dx+" "+dy+")"}>
              <rect width="96" height="42" rx="20" fill={active===i?"#172e2b":"#fffdf5"} stroke="#172e2b" strokeWidth="2"/>
              <text x="48" y="29" textAnchor="middle" fontWeight="750" fontSize="24"
                fill={active===i?"#fffdf5":"#172e2b"}>{countries[i]}</text>
            </g>
          </g>)}
      </svg>
    </div>
    <div className="waypoints">
      {["Skills","Files","Findings"].map((label,i)=><div className="stat" key={label}>
        <b>{totals[i]}</b>{label}
      </div>)}
    </div>
    <p>Totals reflect the scans in this tab. The flight is decorative. We don’t track user locations.</p>
  </div>;
}
