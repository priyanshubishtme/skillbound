import { brand } from "../config/brand";

export function Logo({dashboard}:{dashboard?:()=>void}={}) {
  return <a className="logo" href={dashboard?"/dashboard":"/"} onClick={dashboard?e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();dashboard()}}:undefined} aria-label={brand.name + (dashboard?" dashboard":" home")}>
    <svg viewBox="0 0 48 48" width="42" aria-hidden="true">
      <path fill="currentColor" d="M2 13Q15 14 22 23V43Q14 36 2 35ZM46 13Q33 14 26 23V43Q34 36 46 35Z"/>
      <path d="M24 0Q25 10 34 11Q25 12 24 22Q23 12 14 11Q23 10 24 0"/>
    </svg>
    {brand.name}
  </a>;
}

export function Arrow({ down = false }: { down?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={down ? "M12 2v20m-8-9 8 9 8-9" : "M5 19 19 5M5 5h14v14"} />
  </svg>;
}

export function Header() {
  return <header>
    <Logo/>
    <nav aria-label="Main">
      <a className="member-link" href="/find">Find a skill</a>
      <a className="member-link" href="/dashboard">Dashboard</a>
      <a className="preview-login" href="/guide">Guide</a>
      <a href="#how">How it works</a>
      <a href="#faq">FAQ</a>
    </nav>
    <div className="quick-links">
    <a className="member-link" href="/guide">Guide</a>
    <a className="preview-login" href="/login">Sign in</a>
    <a className="account-link" href="/account" aria-label="Account settings" title="Account settings">
      <svg viewBox="0 0 24 24" width="21" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>
      </svg><span>Account</span>
    </a>
    <a className="github" href={brand.repository} target="_blank" rel="noopener noreferrer">
      GitHub <Arrow/>
    </a></div>
  </header>;
}
