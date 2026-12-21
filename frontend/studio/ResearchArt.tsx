const times=(length:number)=>Array.from({length},(_,i)=>i);
export function ResearchArt({topic,ink,pop,paper}:{topic:number;ink:string;pop:string;paper:string}){
  const pale="#fff8e6";
  const lines=(x:number,y:number)=><path d={"M"+x+" "+y+"h74m-74 14h61m-61 14h68m-68 14h45"} stroke={ink} strokeWidth="5" fill="none"/>;
  switch(topic){
    case 1:return <>
      <path d="M18 41H167V116H90L47 151L51 116H18Z"/>
      {[54,92,130].map(x=><circle key={x} cx={x} cy="79" r="10" fill={paper}/>)}
      <path d="M69 132H184V202H169L173 230L130 202H69Z" fill={pop}/>
      <path d="M81 168H98L105 145L118 186L131 152L145 168H171" stroke={ink} strokeWidth="5" fill="none"/>
    </>;
    case 2:return <>
      <path d="M34 79H166V221H34Z" fill={pale}/><path d="M48 120H108V210H48ZM120 120H154V210H120Z"/>
      <path d="M22 227H178" stroke={ink} strokeWidth="9"/>
      {times(7).map(i=><path key={i} d={"M"+(42+16.6*i)+" 45h17L"+(40+24*i)+" 92a12 12 0 0 1 -24 0Z"} fill={i%2?pop:ink}/>)}
      <circle cx="78" cy="159" r="20" fill={pop}/>
    </>;
    case 3:return <><rect x="34" y="32" width="132" height="174" rx="6" fill={pale}/>{lines(50,60)}
      <circle cx="111" cy="144" r="43" fill={pop} stroke={ink} strokeWidth="8"/>
      <path d="M90 144L106 159L134 126M142 176L182 223" fill="none" stroke={ink} strokeWidth="10"/></>;
    case 4:return <>{[20,106].map(x=><g key={x} transform={"translate("+x+" 48)"}>
      <path d="M0 10H71V76Q70 135 5 145L0 119Q39 108 38 82H0Z"/>
      <circle cx="34" cy="45" r="22" fill={pop}/></g>)}
      <path d="M20 212H180" stroke={ink} strokeWidth="8"/></>;
    case 5:return <><rect x="28" y="49" width="144" height="176" rx="8" fill={pale}/>
      <rect x="64" y="29" width="72" height="35" rx="9"/>
      {[90,136,182].map((y,i)=><g key={i}><circle cx="61" cy={y} r="16" fill={i===2?paper:pop}/>
        <path d={"M90 "+y+"h61"} stroke={ink} strokeWidth="7"/>
        {i<2&&<path d={"M51 "+y+"l8 8 14 -18"} fill="none" stroke={ink} strokeWidth="5"/>}</g>)}</>;
    case 6:return <><circle cx="100" cy="127" r="82" fill={pop}/>
      <path d="M100 53V205M54 205H146M22 82L178 58" stroke={ink} strokeWidth="8"/>
      {[44,156].map((x,i)=><g key={i} transform={"translate("+x+" "+(77-i*16)+")"}>
        <path d="M-33 75L0 0L33 75" fill="none" stroke={ink} strokeWidth="4"/>
        <path d="M-36 75A36 36 0 0 0 36 75Z"/></g>)}</>;
    case 7:return <>{times(7).map(i=><rect key={i} x={20+i*24} y={214-[55,72,112,91,141,115,175][i]} width="18" height={[55,72,112,91,141,115,175][i]} rx="9"/>)}
      <path d="M20 108L85 42L131 67L177 23" fill="none" stroke={pop} strokeWidth="10"/><path d="M15 226H187" stroke={ink} strokeWidth="6"/></>;
    case 8:return <g transform="rotate(-10 100 130)">
      <path d="M26 44H170V229H26Z"/><path d="M40 32H184V216H40Z" fill={pale}/>
      <path d="M54 52H168V90H54Z" fill={pop}/>{lines(54,109)}{lines(54,165)}
      <path d="M136 104H170V198L153 182L136 198Z"/></g>;
    case 9:return <><circle cx="100" cy="72" r="49" fill={pop}/>
      <path d="M100 59V118M47 174V118H153V174" stroke={ink} strokeWidth="7" fill="none"/>
      <circle cx="47" cy="188" r="37"/><rect x="120" y="156" width="66" height="66" fill={pale}/>
      <g fontFamily="Georgia" fontSize="38" textAnchor="middle"><text x="47" y="200" fill={pop}>A</text><text x="153" y="202">B</text></g></>;
    case 10:return <><circle cx="102" cy="84" r="58" fill={pop}/>
      <path d="M14 103L100 46L186 103ZM16 197H184V208H16ZM9 214H191V225H9Z"/>
      {times(5).map(i=><rect key={i} x={25+i*33} y="111" width="17" height="79"/>)}</>;
    case 11:return <>{times(4).map(i=><ellipse key={i} cx="100" cy="130" rx="39" ry="94" stroke={i%2?ink:pop} strokeWidth="9" fill="none" transform={"rotate("+i*45+" 100 130)"}/>)}
      <circle cx="100" cy="130" r="20" fill={pale}/></>;
    case 12:return <><rect x="30" y="32" width="140" height="193" fill={pale}/><path d="M57 78h83M57 106h65M57 134h86" stroke={ink} strokeWidth="7"/><path d="M72 172l19 19 46-48" stroke={pop} strokeWidth="14" fill="none"/></>
    case 13:return <><circle cx="100" cy="130" r="88" fill={pale}/><circle cx="100" cy="83" r="18"/><path d="M40 110Q100 134 160 110M100 120V149L73 194M100 149L127 194" stroke={ink} fill="none" strokeWidth="16"/></>
    case 14:return <><path d="M20 48L100 128L180 48V128L100 208L20 128Z"/><circle cx="100" cy="66" r="26" fill={pop}/></>
    case 15:return <>{times(4).map(i=><rect key={i} x={24+i*40} y={42+i*30} width="31" height={170-i*30} fill={i===2?pop:ink}/>)}</>
    case 16:return <><circle cx="100" cy="130" r="83"/><path d="M100 130V47A83 83 0 0 1 183 130Z" fill={pop}/><circle cx="100" cy="130" r="34" fill={pale}/></>
    case 17:return <><path d="M112 142L174 218" stroke={ink} strokeWidth="26"/><circle cx="85" cy="100" r="59" stroke={ink} strokeWidth="16" fill={pale}/><circle cx="85" cy="100" r="29" fill={pop}/></>
    default:return null
  }
}
