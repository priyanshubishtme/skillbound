import {useState,ReactNode} from "react";

export function Drop({children,receive,disabled=false}:{children:ReactNode;receive:(file:File)=>void;disabled?:boolean}){
  const [over,highlight]=useState(false);
  const [message,warn]=useState("");
  return <div className="drop-file" data-over={over}
    onDragOver={e=>{e.preventDefault();highlight(!disabled)}}
    onDragLeave={()=>highlight(false)}
    onDrop={e=>{
      e.preventDefault();highlight(false);
      if(disabled)return;
      const files=e.dataTransfer.files;
      if(files.length!==1)return warn("Drop one file at a time.");
      warn("");receive(files[0])
    }}>
    {children}
    {message&&<span role="alert">{message}</span>}
  </div>
}
