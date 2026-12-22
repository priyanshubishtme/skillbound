import {useEffect,useRef,useState} from "react";
import {Print} from "./Print";
import "./gallery.css";

type Props={
  labels:readonly string[];
  active:number;
  select:(i:number)=>void;
  open:()=>void;
  title:string;
  offset?:number;
};

export function Gallery({labels,active,select,open,title,offset=0}:Props){
  const [focus,zoom]=useState(false);
  const room=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const scene=useRef<ReturnType<typeof import("./museum").createRoom>|null>(null);
  const [ready,setReady]=useState(false);
  function enter(){
    roll(false);zoom(true);
    if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      room.current?.animate([{transform:"scale(1)"},{transform:"scale(1.15)"}],{duration:350,easing:"ease-in-out"})
    }
    open()
  }
  const [flat,toggle]=useState(false);
  const [drag,move]=useState(0);
  useEffect(()=>{
    if(flat)return;
    let done=false;
    const surface=canvas.current!;
    const fail=()=>{if(!done){setReady(false);toggle(true)}};
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting||done)return;
      observer.disconnect();
      import("./museum").then(({createRoom})=>{
        if(done)return;
        scene.current=createRoom(surface,Array.from(surface.querySelectorAll("svg")),fail);
        setReady(true)
      }).catch(fail)
    });
    observer.observe(surface);
    return ()=>{done=true;observer.disconnect();scene.current?.dispose();scene.current=null;setReady(false)}
  },[flat,labels.length]);
  useEffect(()=>{scene.current?.update(active,drag,focus)},[active,drag,focus,ready]);
  const origin=useRef<number|null>(null);
  const dragged=useRef(false);
  const lastWheel=useRef(0);
  const selection=useRef(select);
  useEffect(()=>{selection.current=select},[select]);
  const [rolling,roll]=useState(false);
  const [hover,pause]=useState(false);
  const total=labels.length;
  useEffect(()=>{if(!room.current?.clientWidth)roll(false)},[active]);
  useEffect(()=>{
    if(!rolling||hover||flat||drag||focus||!room.current?.clientWidth)return;
    const timer=window.setTimeout(()=>{
      if(!document.hidden&&room.current?.clientWidth)selection.current((active+1)%total);
      else roll(false)
    },3600);
    return ()=>clearTimeout(timer)
  },[rolling,hover,flat,drag,focus,active,total]);
  const wrap=(i:number)=>(i%total+total)%total;
  function turn(delta:number){roll(false);zoom(false);select(wrap(active+delta))}
  return <section className="rotunda" aria-label={title}>
    <p style={{paddingTop:18}}>{offset?"Start with a question. Download an evidence plan or turn it into a reusable skill.":"Choose a task, customize the instructions and download a prompt to use in your AI chat."}</p>
    <div className="hall-top">
      <small>{offset?"RESEARCH PLANS":"PROMPT TEMPLATES"}　/　{total}</small>
      <select aria-label="Select a print" value={active} onChange={e=>{roll(false);zoom(false);select(+e.target.value)}}>
        {labels.map((label,i)=><option key={label} value={i}>{label}</option>)}
      </select>
      {!flat&&<button aria-pressed={rolling} onClick={()=>{zoom(false);roll(!rolling)}}>{rolling?"Pause tour":"Play tour ▷"}</button>}
      <button onClick={()=>{roll(false);toggle(!flat)}}>{flat?"3D gallery":"Grid view"}　{flat?"◉":"▦"}</button>
    </div>
    {flat?<div className="flat-art">{labels.map((label,i)=>
      <button key={label} aria-pressed={i===active} onClick={()=>{select(i);enter()}}>
        <Print index={i+offset} topic={offset?i:undefined}/>{label}
      </button>)}</div>:
    <div className="room" ref={room} data-zoom={focus} role="group" aria-label="Drag or use arrow keys to turn the gallery" tabIndex={0}
      onKeyDown={e=>{
        if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();turn(e.key==="ArrowRight"?1:-1)}
        if(e.key==="Enter"&&e.target===e.currentTarget)enter()
      }}
      onMouseEnter={()=>pause(true)} onMouseLeave={()=>pause(false)}
      onPointerDown={e=>{roll(false);if(!e.isPrimary||e.button!==0)return;origin.current=e.clientX;dragged.current=false}}
      onPointerMove={e=>{
        if(origin.current===null||!e.isPrimary)return;
        const diff=e.clientX-origin.current;
        if(Math.abs(diff)>7){dragged.current=true;e.currentTarget.setPointerCapture(e.pointerId)}
        if(dragged.current)move(diff)
      }}
      onPointerCancel={()=>{move(0);origin.current=null}}
      onPointerUp={e=>{
        if(origin.current===null)return;
        const delta=origin.current-e.clientX;
        if(Math.abs(delta)>25)turn(Math.sign(delta)*Math.min(3,Math.ceil(Math.abs(delta)/180)));
        origin.current=null;move(0)
      }}
      onWheel={e=>{if(Math.abs(e.deltaX)>Math.max(24,Math.abs(e.deltaY))&&Date.now()-lastWheel.current>360){
        lastWheel.current=Date.now();turn(Math.sign(e.deltaX))
      }}}>
      <canvas ref={canvas} aria-hidden="true" style={{width:"100%",height:"100%",display:"block"}} onClick={e=>{
        if(dragged.current)return;
        const hit=scene.current?.pick(e.clientX,e.clientY)??-1;
        if(hit===active)enter();else if(hit>=0){zoom(false);select(hit)}
      }}>
        {labels.map((label,i)=><Print key={label} index={i+offset} topic={offset?i:undefined}/>)}
      </canvas>
      {!ready&&<div className="framed" style={{transform:"translate(-50%,-50%)"}}><Print index={active+offset} topic={offset?active:undefined}/></div>}
    </div>}
    <div className="caption-row">
      <div aria-live="polite"><small>{String(active+1).padStart(2,"0")} / {total}　·　{title}</small>
        <h2 key={active}>{labels[active]}</h2></div>
      <div className="hall-buttons">
        <button aria-label="Previous print" onClick={()=>turn(-1)}>←</button>
        <button aria-label="Next print" onClick={()=>turn(1)}>→</button>
        <button onClick={enter}>Open print ↗</button>
      </div>
    </div>
    {!flat&&<p>{rolling?(hover||focus||drag?"Tour paused while you inspect the artwork. Move away to resume.":"Tour playing · Next in 3.6 seconds — "+labels[wrap(active+1)]):"Drag or use the arrows to choose. Play tour cycles through the collection every 3.6 seconds."}</p>}
  </section>
}
