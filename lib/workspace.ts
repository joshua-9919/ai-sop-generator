import {track} from './shipsite-events';
export type Space={id:string;name:string|null;role:'Viewer'|'Editor'|'Owner'};
export type Asset={asset:string;rev:number;stamp:number;name:string;tags:string};
export async function api(op:string,data:object={}){
 const r=await fetch('/api/workspace/'+op,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',...(navigator.webdriver?{'x-automation':'1'}:{})},body:JSON.stringify(data),keepalive:op==='event'});
 const result=await r.json().catch(()=>null);
 if(!result||!r.ok)throw Error(result?.error||'Workspace unavailable. Try again.');return result;
}
let id='';
export function record(kind:string,space=''){
 try{track('workspace_'+kind,{moment:'workspace_'+kind})}catch{}
 try{if(!id){id=sessionStorage.getItem('ws:visit')||crypto.randomUUID();sessionStorage.setItem('ws:visit',id)}}catch{id||=crypto.randomUUID()}
 return api('event',{kind,space,sid:id}).catch(()=>null);
}
