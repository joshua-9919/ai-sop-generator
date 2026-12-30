'use client';
import {track} from '../../lib/shipsite-events';
import {useState,useEffect,useRef} from 'react';
import {ToolFrame,PrimaryAction} from '../Layout';
import {empty,generate,valid,type Notes,type Draft} from '../../lib/procedure';
import {sop,editorText as e,options,type UiStrings} from '../../lib/ui-strings';
import library from '../../content/library.json';
import {Editor,Paper} from './Editor';
const example={...empty,notes:sop.example},sampleDraft=generate(example);
const key='sop:local',quota='sop:count';
let session='';
async function count(consume=false){
 let stored=true;
 try{session=localStorage.getItem(quota)||session}catch{stored=false}
 if(!/^[a-f0-9-]{36}$/i.test(session))session=crypto.randomUUID();
 try{if(localStorage.getItem(quota)!==session)localStorage.setItem(quota,session)}catch{stored=false}
 const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device:session,consume}),signal:AbortSignal.timeout(12000)});
 // Standalone static copies have no allowance endpoint. Mirror its UTC cap
 // locally there; rate limits and service errors remain authoritative.
 if([404,405,501].includes(r.status)){
  const day=Math.floor(Date.now()/86400000),key='sop:static-allowance';
  const entry=JSON.parse(localStorage.getItem(key)||'null');
  const used=entry?.day===day?entry.used:0;
  const allowed=!consume||used<3,next=used+Number(consume&&allowed);
  if(consume&&allowed)localStorage.setItem(key,JSON.stringify({day,used:next}));
  return {left:3-next,stored,allowed};
 }
 const {left}=await r.json();if(!Number.isInteger(left)||(!r.ok&&r.status!==429))throw Error();
 return {left:Number(left),stored,allowed:r.ok};
}
type Work={template?:string,input:Notes,d?:Draft,sample?:boolean};
const packingPreview={...sampleDraft,title:'Packing a shipment',purpose:'Prepare a parcel for dispatch.',roles:sampleDraft.roles.split('\n')[0]};
export function Generator({u,home=false,compactSample=false}:{u:UiStrings;home?:boolean;compactSample?:boolean}){
 const [work,set]=useState<Work>({input:empty}),[backup,backupSet]=useState<Work>(),[old,keep]=useState<Work>();
 const {input,d}=work,[edit,editing]=useState(true),[err,error]=useState(''),[notice,msg]=useState(''),[saved,save]=useState(false),[confirm,ask]=useState(false);
 const [usage,refresh]=useState({left:-1,stored:true}),[job,progress]=useState<{done:number,total:number}>(),[version,bump]=useState(0);
 const worker=useRef<Worker|null>(null),notes=useRef<HTMLTextAreaElement>(null),result=useRef<HTMLDivElement>(null);
 const [hydrated,markReady]=useState(false);
 useEffect(()=>{
 markReady(true);
 try {
   const previous=JSON.parse(sessionStorage.getItem('sop:working')||'null');
   if(previous?.input && Object.keys(empty).every(k=>typeof previous.input[k]==='string') && (!previous.d || valid(previous.d))){
     set(previous);editing(!previous.d);
   }
 }catch{}
 try {
   const raw=sessionStorage.getItem('sop:handoff');
   sessionStorage.removeItem('sop:handoff');
   if(raw && location.pathname==='/' && performance.getEntriesByType('navigation').every(n=>(n as PerformanceNavigationTiming).type==='navigate')){
     const {notes:text,template:id,from,time}=JSON.parse(raw);
     const source=id==='scribe-alternative'?'/scribe-alternative/':id==='shipping-discrepancy-checklist'?'/shipping-discrepancy-checklist/':id==='worksheet'?'/templates/':`/templates/${id}-sop/`;
     const ref=new URL(document.referrer);
     if(['scribe-alternative','shipping-discrepancy-checklist','worksheet','employee-onboarding','ecommerce-order-fulfillment','store-opening-closing'].includes(id) && from===source && ref.origin===location.origin && ref.pathname===source && Date.now()-time>=0 && Date.now()-time<60000 && typeof text==='string' && text.trim()){
       open({template:id,input:{...empty,notes:text}});
       msg('Template notes loaded. Review them before generating.');
       track('template_entry',{tool:id});
     }
   }
 }catch{ /* Storage or referrer unavailable. Leave the current editor intact. */ }
 const selected=new URLSearchParams(location.search).get('template');
 const t=library.find(row=>row[0]===selected);
 if(t)track('template_entry',{tool:t[0]});
 if(t)set({template:t[0],input:{...empty,title:t[1]+' SOP',reader:t[2],notes:[...t.slice(5,9),`If ${t[9].toLowerCase()}, ${t[10].toLowerCase()}`].join('.\n')+'.'}});
 function sync(){count().then(refresh).catch(()=>refresh({left:-1,stored:true}));try{save(!!localStorage.getItem(key))}catch{}}sync();const timer=setInterval(sync,60000);window.addEventListener('storage',sync);return()=>{worker.current?.terminate();clearInterval(timer);window.removeEventListener('storage',sync)}},[]);
 const demo=input.notes===example.notes,size=Array.from(input.notes).length,problem=size>12000?u.long:Array.from(input.notes.trim()).length<20?u.short:!demo&&!usage.left?u.limit:'';
 function clear(){error('');msg('');ask(false)}
 function update(field:keyof Notes,value:string){clear();set({...work,input:{...input,[field]:value}})}
 function open(w:Work){clear();set(w);bump(n=>n+1);editing(!w.d);requestAnimationFrame(()=>{(w.d?result.current:notes.current)?.focus({preventScroll:true});document.getElementById('tool')?.scrollIntoView({block:'start'})})}
 function tryExample(){if(backup){open(backup);backupSet(undefined)}else{backupSet(work);open({input:example})}}
 function stop(){worker.current?.terminate();worker.current=null;progress(undefined)}
 useEffect(()=>{
   if(!hydrated)return;
   try{
     if(work.d || (Object.keys(empty) as (keyof Notes)[]).some(field=>work.input[field]!==empty[field]))sessionStorage.setItem('sop:working',JSON.stringify(work));
     else sessionStorage.removeItem('sop:working');
   }catch{}
 },[work,hydrated]);
 const template=work.template==='worksheet'?'worksheet':library.find(row=>row[0]===work.template)?.[0];
 function run(){
 if(job)return;clear();
 if(problem){error(problem||u.limit);notes.current?.focus();return}
 progress({done:0,total:0});
 try{const w=new Worker(new URL('./draft.worker.ts',import.meta.url));worker.current=w;
 w.onerror=()=>{stop();error(u.load)};
 w.onmessage=async ({data})=>{if(w!==worker.current)return;
 if('done' in data){progress(data);return}
 if(data.error||!valid(data.draft)){stop();error(u.invalid);return}
 if(!demo){try{const daily=await count(true);refresh(daily);if(w!==worker.current)return;if(!daily.allowed){stop();error(u.limit);return}}catch{if(w===worker.current){stop();error(sop.quotaError)}return}}
 stop();if(d)keep(work);
 open({template,input,d:data.draft,sample:demo})};w.postMessage(input)
 }catch{stop();error(u.load)}
 }
 function store(action:string){try{clear();if(action===e.clear){localStorage.removeItem(key);save(false);msg(e.cleared)}else if(action===e.restore){const next=JSON.parse(localStorage.getItem(key)||'null');if(!next||!valid(next.d))throw Error();keep(work);open(next)}else if(saved&&!confirm)ask(true);else{localStorage.setItem(key,JSON.stringify(work));save(true);msg(e.saved)}}catch{msg(e.storeError)}}
 const state=job?'working':err?'error':d&&!edit?'success':'idle';
 const exampleButton=<button className="quiet" aria-controls={!d&&!job?"process-notes packing-sample":"process-notes"} data-shipsite-example={backup?undefined:"notes"} data-shipsite-sample="true" disabled={!!job} onClick={tryExample}>{backup?u.discard:u.example}</button>;
 return <><a href="/screen-recording-to-sop/">Screen Recording to SOP →</a><ToolFrame id="tool" label={u.start}>
 <div className="ss-stack composer" data-capability="draft" data-operation="tool-spec" data-state={state} data-error={err?'notes':undefined} data-shipsite-sample={(demo||(!edit&&work.sample))?'true':undefined}>
 {edit?<><div id="entry" className="ss-stack"><div className="ss-repel"><label htmlFor="process-notes"><strong>{u.notes}</strong></label>{(backup||d||job)&&exampleButton}</div>
 <div className="ss-fields"><div className="ss-field"><textarea data-clarity-mask="true" className="ss-field-control" rows={10} id="process-notes" data-tool-input="notes" ref={notes} value={input.notes} onChange={ev=>update('notes',ev.target.value)} readOnly={!!job} placeholder={u.placeholder} aria-describedby="counter" aria-invalid={!!err}/></div></div>
 <div className="ss-repel"><small id="counter">{size?`${size.toLocaleString('en-US')} / 12,000`:u.hint}</small>{saved&&!job&&<button className="quiet" onClick={()=>store(e.restore)}>{e.restore}</button>}</div></div>
 <details className="settings"><summary>{u.more}</summary><div className="pair">{options.map(o=><label key={o.id}>{o.label}{'options' in o?<select disabled={!!job} data-tool-input={o.id} value={input[o.id]} onChange={ev=>update(o.id,ev.target.value)}>{o.options.map(opt=><option key={opt.value} value={opt.value}>{opt.label}</option>)}</select>:<input disabled={!!job} value={input[o.id]} data-tool-input={o.id} onChange={ev=>update(o.id,ev.target.value)}/>}</label>)}</div></details>
 {err&&<p role="alert">{err}</p>}
 <PrimaryAction data-jtbd-action="draft" data-tool-action="draft" aria-disabled={!!problem||!!job} aria-busy={!!job} onClick={run}>{job?u.wait:!size?u.add:problem===u.short||problem===u.long?problem:u.start}</PrimaryAction>
 {job&&<div className="ss-stack" role="status"><strong>{job.total&&job.done===job.total?u.checking:u.wait} {job.total?`${job.done} / ${job.total}`:''}</strong><progress max={job.total||1} value={job.done} aria-label={u.wait}/><button onClick={stop}>{u.cancel}</button></div>}
 {d&&!job&&<button className="quiet" onClick={()=>open(work)}>{e.back}</button>}</>:d&&<div className="ss-stack answer" tabIndex={-1} ref={result}><div className="ss-repel"><button className="quiet" onClick={()=>editing(true)}>{e.edit}</button>{backup&&<button className="quiet" onClick={tryExample}>{u.discard}</button>}<button className="quiet" onClick={()=>{keep(work);open({input:empty});backupSet(undefined)}}>{e.newDraft}</button></div>
 <Editor template={template} key={version} d={d} sample={!!work.sample} change={v=>{clear();set({...work,d:v})}}/>
 <div className="ss-cluster"><button onClick={()=>store(e.save)}>{confirm?e.confirm:e.save}</button>{saved&&<button onClick={()=>store(e.clear)}>{e.clear}</button>}</div></div>}
 {old&&!job&&<button className="quiet" onClick={()=>{keep(work);open(old)}}>{u.previous}</button>}
 {notice&&<p role="status">{notice}</p>}{usage.left>=0&&<small>{usage.left} {u.remaining} {!usage.stored&&u.storage}</small>}
 <span role="status" className="visually-hidden">{!edit&&d?.title}</span>
 </div></ToolFrame>
 {!d&&!job&&<div data-shipsite-sample="true" id="packing-sample" className="sample"><div className="ss-stack"><h2>{u.seed}</h2><p>{home||compactSample?sop.example.split('\n').slice(0,2).join('\n'):sop.example}</p></div><div className="ss-stack"><div className="ss-repel"><h2>{e.sample}</h2>{!backup&&exampleButton}</div><output aria-label={e.sample} htmlFor="process-notes">{home||compactSample?<p>{sampleDraft.steps.length} steps, {sampleDraft.exceptions.length} exception and {sampleDraft.checks.length} final check</p>:<ol>{sampleDraft.steps.map((s,i)=><li key={i}>{s}</li>)}</ol>}</output><details><summary>{u.preview}</summary><Paper d={home||compactSample?packingPreview:sampleDraft}/></details><small data-shipsite-example-credit="notes">{u.credit}</small></div></div>}
 </>
}
