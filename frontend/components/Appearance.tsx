"use client";
import {useEffect} from "react";

type Theme = {accent?:string;preview?:boolean;headline?:string;intro?:string};
let pending: Promise<Theme | null> | undefined;

export function loadAppearance(): Promise<Theme | null>{
  return pending ??= fetch("/api/appearance").then(r=>r.ok?r.json():null).finally(()=>{pending=undefined});
}

export function Appearance(){
  useEffect(()=>{
    loadAppearance().then(data=>{
      document.documentElement.toggleAttribute("data-preview", data?.preview === true);
      const accent=({Apricot:"#f6ad81",Mint:"#8ed8b8",Lilac:"#c8b2ef"} as Record<string,string>)[data?.accent??""];
      if(accent)document.documentElement.style.setProperty("--gold",accent)
    }).catch(()=>{})
  },[]);
  return null
}
