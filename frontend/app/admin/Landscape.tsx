export function Landscape(){
  const trees=(n:number)=>Array.from({length:n},(_,i)=>
    <use key={i} href="#pine" transform={"translate("+i*42+" 0) scale("+(0.46+(i*7%9)/12)+")"}/>);
  return <svg className="valley" viewBox="0 0 960 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sunrise" x2="0" y2="1">
        <stop stopColor="#77a6bd"/><stop offset=".56" stopColor="#ffb694"/><stop offset="1" stopColor="#377e91"/>
      </linearGradient>
      <path id="pine" d="M-3 0V-42L-38-29L-13-75L-31-64L-9-110L-20-99L0-161L21-100L10-108L32-62L15-72L39-30L3-42V0Z"/>
    </defs>
    <path fill="url(#sunrise)" d="M0 0H960V300H0Z"/>
    <circle cx="695" cy="94" r="52" fill="#fff1c7"/>
    <path fill="#e8d1c7" d="M280 151L520 22L610 90L648 76L714 129L844 29L960 87V175H280Z"/>
    <path fill="#a48d95" d="M300 160L520 22L489 87L518 66L490 122L630 137L751 111L844 29L822 106L960 78V166Z"/>
    <path fill="#41687a" d="M0 160V0L399 15L578 131L670 158L851 120L960 54V166Z"/>
    <path fill="#70a4ab" d="M0 163H960V300H0Z"/>
    <path fill="#ffceaa" d="M514 164H818L623 171H762L657 177H735L611 182H778L501 197L655 186H582L678 174H537L603 169Z"/>
    <g fill="#284d5c" transform="translate(750 177) scale(.43)">{trees(15)}</g>
    <path fill="#193947" d="M0 69L381 111L570 193L673 222L459 236H0Z"/>
    <g fill="#193947" transform="translate(0 204)">{trees(14)}</g>
    <path fill="#ac5943" d="M0 248Q280 275 480 238T960 237V300H0Z"/>
    <g transform="translate(693 193)">
      <path d="M-9 15L-21 50H-11L2 29L9 51H22L9 11" fill="#173a54"/>
      <rect x="-19" y="-31" width="25" height="44" rx="10" fill="#263650"/>
      <path d="M-9 16L-4-24L8-25L19 15Z" fill="#ff5138"/>
      <circle cy="-33" cx="5" r="10" fill="#f2b18d"/>
      <path d="M-6-33Q-6-53 15-40L21-36Z" fill="#c53831"/>
      <path d="M-21 48H-8L-5 54H-22ZM8 49H23L27 54H8Z" fill="#ffd25b"/>
    </g>
    <path fill="#112936" d="M0 240Q520 312 712 267T960 205V300H0Z"/>
    <g className="grove" fill="#112936" transform="translate(810 275) scale(1.6)">{trees(5)}</g>
  </svg>
}
