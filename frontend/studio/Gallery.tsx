import {useRef,useState} from "react";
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
  const [flat,toggle]=useState(false);
  const [drag,move]=useState(0);
  const origin=useRef<number|null>(null);
  const dragged=useRef(false);
  const lastWheel=useRef(0);
  const total=labels.length;
  const wrap=(i:number)=>(i%total+total)%total;
  function turn(delta:number){select(wrap(active+delta))}
  return <section className="rotunda" aria-label={title}>
    <div className="hall-top">
      <small>EXHIBITION　/　{total} PRINTS</small>
      <button onClick={()=>toggle(!flat)}>{flat?"3D gallery":"Grid view"}　{flat?"◉":"▦"}</button>
    </div>
    {flat?<div className="flat-art">{labels.map((label,i)=>
      <button key={label} aria-pressed={i===active} onClick={()=>{select(i);open()}}>
        <Print index={i+offset}/>{label}
      </button>)}</div>:
    <div className="room" role="group" aria-label="Drag or use arrow keys to turn the gallery" tabIndex={0}
      onKeyDown={e=>{
        if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();turn(e.key==="ArrowRight"?1:-1)}
        if(e.key==="Enter"&&e.target===e.currentTarget)open()
      }}
      onPointerDown={e=>{if(!e.isPrimary||e.button!==0)return;origin.current=e.clientX;dragged.current=false}}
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
      {labels.map((label,i)=>{
        const d=wrap(i-active+Math.floor(total/2))-Math.floor(total/2);
        if(Math.abs(d)>3)return null;
        const x=d*132;
        return <button key={label} className="framed" tabIndex={d===0?0:-1}
          aria-label={(d?"Focus ":"Open ")+label} aria-current={d===0?true:undefined}
          style={{transform:"translate(-50%,-50%) translate3d(calc("+x+"% + "+drag*.38+"px),0,"+(d*d*2.3)+"cqw) rotateY("+(-d*14)+"deg)",
            transition:drag?"none":undefined,zIndex:10-Math.abs(d)}}
          onClick={e=>{if(e.detail&&dragged.current)return; if(d)select(i);else open()}}>
          <Print index={i+offset}/><span data-caption={label}/>
        </button>
      })}
    </div>}
    <div className="caption-row">
      <div aria-live="polite"><small>{String(active+1).padStart(2,"0")} / {total}　·　{title}</small>
        <h2 key={active}>{labels[active]}</h2></div>
      <div className="hall-buttons">
        <button aria-label="Previous print" onClick={()=>turn(-1)}>←</button>
        <button aria-label="Next print" onClick={()=>turn(1)}>→</button>
        <button onClick={open}>Open print ↗</button>
      </div>
    </div>
    {!flat&&<p>Drag, swipe or use the arrow keys. Open a print to customize it.</p>}
  </section>
}
