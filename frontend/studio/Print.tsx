import {ResearchArt} from "./ResearchArt";
import {useId} from "react";

export const palettes=[
  ["#f6b8a5","#205143","#fcdf4c"],["#ffdf65","#223ea2","#fff8e7"],
  ["#25499e","#ffe59c","#ff744c"],["#b3deda","#222d66","#ed613b"],
  ["#ff784e","#41274e","#ffd969"],["#c7b6ec","#154738","#f8f2bf"]
];
const n=(size:number)=>Array.from({length:size},(_,i)=>i);

export function Print({index,topic}:{index:number;topic?:number}){
  const [paper,ink,pop]=palettes[index%6];
  const id=useId().replace(/:/g,"");
  const white="#fff7e5";
  const petals=(x:number,y:number,r:number,color:string)=><g transform={"translate("+x+" "+y+")"}>
    {n(9).map(i=><ellipse key={i} cy={r*.6} rx={r*.25} ry={r*.58} fill={color} transform={"rotate("+i*40+")"}/>)}
    <circle r={r*.28} fill={ink}/>
  </g>;
  return <svg aria-hidden="true" viewBox="0 0 200 260" fill={ink} width="200">
    <defs><pattern id={id} patternUnits="userSpaceOnUse" width="20" height="20">
      <path fill={white} d="M0 0h10v10H0zM10 10h10v10H10z"/>
    </pattern></defs>
    <rect width="200" height="260" fill={paper}/>
    {topic?<ResearchArt topic={topic} ink={ink} pop={pop} paper={paper}/>: [
      <g key="grove">
        <path d="M0 191H200V260H0Z" fill="#2e56bd"/><path d="M0 191H200V260H0Z" fill={"url(#"+id+")"}/>
        <path d="M98 178Q110 66 47 32M106 160Q100 105 167 55" fill="none" stroke={ink} strokeWidth="4"/>
        <path d="M84 75Q23 85 20 39Q66 33 84 75M94 92Q71 51 101 18Q130 58 94 92M122 100Q139 59 179 80Q166 113 122 100"/>
        {[[51,135],[90,112],[143,137],[106,157],[71,174],[132,176]].map(([x,y])=>
          <g key={x}><ellipse cx={x} cy={y} rx="25" ry="29" fill={pop} stroke={ink} strokeWidth="2"/><path d={"M"+(x-13)+" "+y+"q2 -12 10 -14"} stroke={white} fill="none" strokeWidth="5"/></g>)}
        <path d="M18 163H182Q159 226 100 225Q42 224 18 163" fill={white}/>
        {n(7).map(i=><path key={i} d={"M"+(31+i*23)+" 163Q"+(50+i*17)+" 200 "+(73+i*9)+" 218"} stroke="#204cb6" strokeWidth="6" fill="none"/>)}
      </g>,
      <g key="sun"><circle cx="100" cy="115" r="71" fill={pop}/>
        {n(26).map(i=><path key={i} d={"M100 111L95 36H105Z"} transform={"rotate("+i*360/26+" 100 115)"}/>)}
        <circle cx="100" cy="115" r="39" fill={paper}/><circle cx="100" cy="115" r="23"/>
        {n(5).map(i=><path key={i} d={"M0 "+(198+i*11)+"q25 -15 50 0t50 0t50 0t50 0"} fill="none" stroke={ink} strokeWidth="5"/>)}</g>,
      <g key="fruit">{[[94,78],[55,150],[136,154]].map(([x,y],i)=><g key={i} transform={"translate("+x+" "+y+")"}>
        <circle r="48"/><circle r="43" fill={pop}/>{n(10).map(k=><path key={k} d="M0 0V42" stroke={white} strokeWidth="2" transform={"rotate("+k*36+")"}/>)}</g>)}
        <path fill={white} d="M9 161H191Q176 235 100 235T9 161"/>{n(9).map(i=><ellipse key={i} cx={35+i*16} cy={183+11*Math.sin(i*.39)} rx="4" ry="13" fill={paper}/>)}</g>,
      <g key="books">{n(6).map(i=><g key={i} transform={"translate("+(21+i%3*8)+" "+(205-i*27)+")"}>
        <rect rx="12" width={144-i*6} height="26" fill={i%2?pop:ink}/><path d={"M14 6h"+(122-i*6)+"v14H14a7 7 0 0 1 0 -14"} fill={white}/></g>)}
        <circle cx="137" cy="51" r="32" fill={pop}/><path d="M144 80Q144 31 177 15" stroke={ink} strokeWidth="5" fill="none"/></g>,
      <g key="orbit"><circle cx="100" cy="130" r="56" fill={pop}/>
        {n(5).map(i=><ellipse key={i} cx="100" cy="130" rx="34" ry="100" stroke={ink} strokeWidth="4" fill="none" transform={"rotate("+i*36+" 100 130)"}/>)}
        <circle cx="98" cy="30" r="14" fill={white}/><circle cx="39" cy="205" r="10" fill={white}/></g>,
      <g key="flora"><path d="M100 205L52 71M100 205L145 59M100 205V63" stroke={ink} strokeWidth="5"/>
        {petals(53,80,36,pop)}{petals(138,86,37,white)}{petals(96,44,31,pop)}
        <path d="M64 133H136L158 217Q100 250 42 217Z" fill="#2456bd"/>
        {n(5).map(i=><path key={i} d={"M"+(70+i*15)+" 134L"+(53+i*23)+" 219"} stroke={white} strokeWidth="8"/>)}</g>,
      <g key="hills"><circle cx="135" cy="68" r="44" fill={pop}/><path d="M0 157L57 58L104 138L157 107L200 164V260H0"/>
        {n(8).map(i=><path key={i} d={"M0 "+(169+i*13)+"Q62 "+(131+i*14)+" 200 "+(181+i*8)} stroke={paper} strokeWidth="5" fill="none"/>)}</g>,
      <g key="chart">{n(6).map(i=><rect key={i} x={16+i*29} y={214-[55,72,112,91,141,175][i]} width="23" height={[55,72,112,91,141,175][i]} rx="11"/>)}
        <path d="M20 108L85 42L131 67L177 23" fill="none" stroke={pop} strokeWidth="10"/><path d="M15 226H187" stroke={ink} strokeWidth="6"/></g>
    ][index%8]}
  </svg>;
}
