import type {Scan} from "./state";
import "./flight.css";

export function ScanActivity({scans}:{scans:Scan[]}){
  const totals=[scans.length,scans.reduce((n,r)=>n+r.report.files,0),scans.reduce((n,r)=>n+r.report.count,0)];
  return <>
    <div className="flight-head"><b>Your scan activity</b><small>THIS TAB</small></div>
    <div className="waypoints">
      {["Skills","Files","Findings"].map((entry,i)=><div className="stat" key={entry}>
        <b>{totals[i]}</b>{entry}
      </div>)}
    </div>
  </>;
}
