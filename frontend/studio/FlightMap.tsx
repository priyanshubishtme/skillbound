import {useEffect, useId, useRef, useState} from "react";
import "./flight.css";

const stops = [
  {x:643,y:184,name:"India",path:"M163 137 Q405 -62 643 184",dx:-56,dy:26},
  {x:782,y:144,name:"Japan",path:"M643 184 Q700 66 782 144",dx:-29,dy:-59},
  {x:336,y:316,name:"Brazil",path:"M782 144 Q640 430 336 316",dx:-84,dy:22},
];
const tasks=["Typical task","Missing input","Boundary"];
const checks=["Read files","Inspect instructions","Review findings"];

type Props={
  stage:number;
  completed:boolean[];
  select?:(index:number)=>void;
  outcomes?:string[];
  scanning?:boolean;
  caption?:string;
};

export function FlightMap({stage,completed,select,outcomes,scanning,caption}:Props){
  const marker=useId().replace(/:/g,"");
  const box=useRef<HTMLDivElement>(null);
  const [tour,setTour]=useState(-1);
  const [run,replay]=useState(0);
  const [visible,show]=useState(false);
  const names=select?tasks:checks;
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
  const focus=tour<0?stage:tour;
  const [manual,setManual]=useState(false);
  useEffect(()=>{setManual(true)},[stage]);
  useEffect(()=>{if(visible)setManual(false)},[visible]);
  const active=manual?stage:focus;
  return <div className="flight" ref={box} data-visible={visible}>
    <div className="flight-head">
      <b>{select?"Test route":"Scan route"}</b>
      <button onClick={()=>{setManual(false);replay(run+1)}}>Replay ↻</button>
    </div>
    <div className="ocean">
      <svg viewBox="0 0 900 430" role="img" aria-label="Illustrated route from California to India, Japan and Brazil">
        <defs>
          <marker id={marker} viewBox="0 0 12 12" refX="19" refY="6" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0 12 6 0 12 3 6Z" fill="#162d2a"/>
          </marker>
        </defs>
        <image href="/earth.svg" width="900" height="430"/>
        <image href="/india.svg" width="900" height="430"/>
        <circle cx="163" cy="137" r="9" fill="#172e2b"/>
        {stops.map((stop,i)=><path key={stop.name} d={stop.path} className="trail"/>)}
        {stops.map((stop,i)=>active>=i||completed[i]?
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
            <circle r="10" fill={completed[i]?"#25714a":"#ffbe39"} stroke="#132a29" strokeWidth="4"/>
            <g transform={"translate("+dx+" "+dy+")"}>
              <rect width="108" height="42" rx="20" fill={active===i?"#172e2b":"#fffdf5"} stroke="#172e2b" strokeWidth="2"/>
              <text x="54" y="29" textAnchor="middle" fontWeight="750" fontSize="24"
                fill={active===i?"#fffdf5":"#172e2b"}>{name}</text>
            </g>
          </g>)}
      </svg>
    </div>
    <div className="waypoints">
      {stops.map((stop,i)=><button key={stop.name} disabled={!select} aria-pressed={select?stage===i:undefined}
        data-active={active===i} onClick={()=>{setManual(true);select?.(i)}}>
        <small>{completed[i]?"✓":"0"+(i+1)} · {stop.name}</small>
        <b>{names[i]}</b>
        {outcomes && <span>{outcomes[i]}</span>}
      </button>)}
    </div>
    <p>{scanning?"Scanning files…":caption||"Select a scenario to compare answers."} The route illustrates the steps, not data transfers.</p>
  </div>;
}
