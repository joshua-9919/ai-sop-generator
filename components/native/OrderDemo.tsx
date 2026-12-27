'use client';
import {useState} from 'react';
import {ToolFrame,Fields,Field} from '../Layout';
import {convert,saveSkill,transfer} from '@/lib/skill';

const labels=['Order ID','Planned units','Counted units','Responsible person','Notify if different'];
export default function OrderDemo({handoff}:{handoff:boolean}){
 const [values,set]=useState(['DEMO-482','12',handoff?'12':'10','Morgan, shipping clerk','Shift lead']);
 const [preview,setPreview]=useState(false);
 const [status,say]=useState('');
 const [order,plan,count,owner,notify]=values.map(s=>s.trim());
 const valid=(s:string)=>/^\d+$/.test(s)&&Number.isSafeInteger(Number(s));
 const missing=values.findIndex(v=>!v.trim());
 const error=missing>=0?`Enter ${labels[missing].toLowerCase()}.`:!valid(plan)||!Number(plan)?'Enter a positive whole number for planned units.':!valid(count)?'Enter a whole number of counted units, zero or more.':'';
 const diff=Number(count)-Number(plan);
 const action=diff?`HOLD — ${Math.abs(diff)} ${diff>0?'extra':'short'}. Pause packing and set this order aside. Recount before proceeding.`:'Match — record the count and continue to the standard packing review.';
 const lines=[`Confirm order ${order} and item code against the pick list. Planned: ${plan}. Counted: ${count}.`,action,`If counts differ, stop shipment. Recheck the item code and recount with a second person. Log both counts, the time and the discrepancy. Notify ${notify} and keep the hold until an authorized decision is recorded.`, 'If counts match, log the result and complete normal checks. A match never authorizes release or clears an earlier hold.',...(handoff?[`Ask the next shift to repeat the order ID, status and next action. Record who accepted the handoff and when.`]:[])];
 const title=`Shipping ${handoff?'handoff':'discrepancy checklist'}: ${order}`;
 const text=[title,`Responsible: ${owner}`,...lines.map(l=>'[ ] '+l)].join('\n');
 function update(i:number,v:string){set(values.map((s,j)=>i===j?v:s));say('')}
 function send(skill:boolean){try{
 if(skill)return transfer(text,false);
 if((localStorage.getItem('sop:local')||sessionStorage.getItem('sop:working'))&&!confirm('Replace your current generator draft with these notes? Saved copies will stay intact.'))return;
 sessionStorage.setItem('sop:handoff',JSON.stringify({notes:text,template:'shipping-discrepancy-checklist',from:location.pathname,time:Date.now()}));location.assign('/');
 }catch{say('Transfer unavailable. Copy the text instead.')}}
 async function copy(){try{await navigator.clipboard.writeText(handoff?convert(text).prompt:text);say(handoff?'Prompt copied.':'Checklist copied.')}catch{say('Clipboard unavailable. Open the text below to copy manually.')}}
 function download(){try{if(handoff)return saveSkill(convert(text).skill);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download='shipping-checklist.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}catch{say('Download unavailable. Try copying instead.')}}
 return <div data-clarity-mask="true"><ToolFrame label="Practice order" input={<div className="ss-stack">
 <div className="ss-cluster"><strong>Fictional order</strong><button className="quiet" onClick={()=>update(2,plan)}>Try match</button><button className="quiet" onClick={()=>update(2,String(Math.max(0,Number(plan)-(Number(plan)>2?2:1))))}>Try mismatch</button></div>
 <Fields columns={2}>{labels.map((label,i)=><Field key={label} label={label} htmlFor={'order-'+i}><input id={'order-'+i} autoComplete="off" inputMode={i===1||i===2?'numeric':'text'} maxLength={120} value={values[i]} onChange={e=>update(i,e.target.value)}/></Field>)}</Fields>
 <p>Local only. Download before leaving. Exporting or opening a tool uses none of your three free daily drafts.</p></div>} result={<div className="ss-stack" style={{overflowWrap:'anywhere'}}>
 <strong role="status">{error||action}</strong>
 {!error&&<><div className="ss-cluster"><button className="ss-primary" onClick={()=>send(handoff)}>{handoff?'Open in SOP to Skill':'Use this template'}</button>{!handoff&&<button className="quiet" onClick={()=>send(true)}>Open in SOP to Skill</button>}<button className="quiet" onClick={download}>{handoff?'Download SKILL.md':'Download .txt'}</button><button className="quiet" onClick={copy}>{handoff?'Copy prompt':'Copy checklist'}</button></div>
 {!preview&&<><strong>{title} · {owner}</strong><ol>{lines.map((l,i)=>i===1?null:<li key={i}>{l}</li>)}</ol></>}<details open={preview} onToggle={e=>setPreview(e.currentTarget.open)}><summary>View {handoff?'prompt':'plain text'}</summary>{preview&&<p style={{whiteSpace:'pre-wrap'}}>{handoff?convert(text).prompt:text}</p>}</details></>}
 <span role="status">{status}</span></div>}/></div>
}
export function Trial(){return <a href="/cloud-workspace/" onClick={()=>{if(!navigator.webdriver)void fetch('/api/_site/events',{method:'POST',keepalive:true,body:JSON.stringify({name:'trial_click',path:'/sop-handoff/'})}).catch(()=>{})}}>Try with a teammate</a>}
