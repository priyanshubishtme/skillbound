import { useState } from "react";

import type { Page } from "./pages";
export { pages, type Page } from "./pages";
export type Book = {
  pinned?:boolean; id:string; name:string; category:string; description:string; source:string; hash:string;
  license:string; url?:string; stars?:number; updated?:string; route:string; tools?:string;
};
export type Report = {coverage:string;caveat:string;inventory:string[];hosts:string[];
  hash:string; score:number; count:number; scanned:string; files:number;
  findings:{file:string;line?:number;level:string;reason:string}[];
};
export type Part = {id:string;title:string;text:string};
export type Scan = {workflow?:string;omitted?:number;importNote?:string;parts:Part[];ticket:string;name:string;source:string;license:string;report:Report;url?:string};
export type Result = {attachments:string[];task:string;rule:string;style:string;ticket:string;body:string;sources:string;report:Report};
export const initial = {workflow:"",audience:"",output:"",checks:"",goal:"",task:"",agent:"",level:"",style:"",tools:"",rule:"",focus:""};
export type Answers = typeof initial;
export function risk(score:number) {
  return score >= 70 ? "High" : score >= 30 ? "Medium" : "Low";
}

export async function api<T>(path:string, data?:object, key=""):Promise<T> {
  const upload = data instanceof FormData;
  const response = await fetch("/api/"+path,{
    method:data ? "POST":"GET",
    headers:{"X-Workspace":"local",...(!upload && data ? {"Content-Type":"application/json"}:{}),
      ...(key ? {"X-Model-Key":key}:{})},
    body:upload ? data : data ? JSON.stringify(data) : undefined,
    signal:AbortSignal.timeout(115000),
  });
  if(response.status===429)throw Error("Request limit reached. Try again in "+(response.headers.get("Retry-After")||"60")+" seconds.");
  if(response.status===401){location.replace("/login");throw Error("Sign in again.")}
  const result = await response.json().catch(()=>null);
  if (!response.ok || !result) throw Error(result?.detail || "Local API unavailable. Check the Python service.");
  return result;
}

export function useStudio() {
  const [answers,setAnswers] = useState(initial);
  const [books,setBooks] = useState<Book[]>([]);
  const [selected,setSelected] = useState<Book[]>([]);
  const [scans,setScans] = useState<Scan[]>([]);
  const [accepted,setAccepted] = useState<string[]>([]);
  const [result,setResult] = useState<Result>();
  const [key,setKey] = useState("");
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");
  const [directoryIntent,setDirectoryIntent]=useState<{query:string;category:string;online?:boolean}>();
  const [query,setQuery] = useState("");
  const [logs,setLogs] = useState<string[]>([]);
  const [principles,describe]=useState("");
  const [template,setTemplate] = useState("");
  const [attachment,attach]=useState<{kind:"designBrief"|"promptDraft";text:string}>();
  const [step,setStep] = useState(0);

  async function run(label:string,job:()=>Promise<void>) {
    if (busy) return;
    setError("");
    setBusy(label);
    try { await job(); }
    catch(e) { setError(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(""); }
  }

  const approved = scans.filter(s=>s.report.score < 30 ||
    (s.report.score < 70 && accepted.includes(s.ticket)));
  const addScan = (row:Scan)=>setScans(old=>[row,...old.filter(s=>s.report.hash!==row.report.hash)]);
  return {principles,describe,attachment,attach,directoryIntent,setDirectoryIntent,template,setTemplate,answers,setAnswers,books,setBooks,selected,setSelected,scans,setScans,
    addScan,accepted,setAccepted,approved,result,setResult,key,setKey,busy,error,setError,
    run,query,setQuery,logs,setLogs,step,setStep};
}

export type StudioState = ReturnType<typeof useStudio> & {download:(books:Book[],query:string)=>void;page:Page;go:(page:Page)=>void};
export type Props = {s:StudioState};
