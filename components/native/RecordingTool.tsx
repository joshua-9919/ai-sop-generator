'use client';
import {useEffect,useRef,useState} from 'react';
import {ToolFrame,PrimaryAction} from '../Layout';
import {Editor} from './Editor';
import type {Draft} from '@/lib/procedure';
import {bytes,seconds,scan,stamp,subtitles,type View} from '@/lib/screen';

function draft(views:View[]):Draft{
 return {title:'Recorded workflow SOP',document_id:'Draft',purpose:'Confirm the recorded workflow before use.',scope:'Recorded steps only',roles:'Confirm the process owner.',prerequisites:'Confirm access and required inputs.',steps:views.map(v=>`[${stamp(v.time)}] ${v.text}`),exceptions:[['Screen differs from the procedure','Stop and request clarification','Process owner']],checks:[{text:'Verify the steps and final result against the recording.',done:false}],revision:['0.1',new Date().toISOString().slice(0,10),'Screen review draft']};
}
export default function RecordingTool(){
 const [phase,set]=useState<'idle'|'permission'|'recording'|'processing'|'review'|'editing'>('idle');
 const [unsupported,disable]=useState(false),[note,say]=useState(''),[progress,bar]=useState(0);
 const [views,show]=useState<View[]>([]),[doc,edit]=useState<Draft>();
 const job=useRef<AbortController|null>(null),stop=useRef(()=>{});
 const input=useRef<HTMLInputElement>(null),captions=useRef<HTMLInputElement>(null);
 function clear(message=''){
  job.current?.abort();job.current=null;stop.current=()=>{};
  set('idle');show([]);edit(undefined);say(message);bar(0);
 }
 useEffect(()=>{
  disable(!navigator.mediaDevices?.getDisplayMedia||typeof MediaRecorder==='undefined');
  const leave=()=>clear();window.addEventListener('pagehide',leave);
  return ()=>{window.removeEventListener('pagehide',leave);job.current?.abort()};
 },[]);
 async function processVideo(blob:Blob){
  clear();const controller=new AbortController();job.current=controller;
  const {signal}=controller;set('processing');say('Opening video locally…');
  try{
   const result=await scan(blob,signal,(items,message,fraction)=>{if(!signal.aborted){show(items);say(message);bar(fraction)}});
   if(!signal.aborted){show(result.views);say(result.notice);set('review')}
  }catch(e){if(!signal.aborted)clear(e instanceof Error&&e.name==='Error'?e.message:'Could not read this recording. Import a playable WebM or MP4 instead.')}
 }
 async function start(){
  clear();const controller=new AbortController();job.current=controller;
  const {signal}=controller;set('permission');say('Choose a test tab to start sharing.');
  const failure='Recording unavailable or permission denied. Import a WebM or MP4 instead.';
  try{
   const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
   const release=()=>stream.getTracks().forEach(track=>track.stop());
   if(signal.aborted){release();return}
   signal.addEventListener('abort',release,{once:true});
   const track=stream.getVideoTracks()[0];if(!track||track.readyState==='ended')throw Error();
   const mimeType=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported?.(type));
   const recorder=new MediaRecorder(stream,mimeType?{mimeType}:undefined);
   const parts:Blob[]=[];let size=0,timer:number,finishing=false;
   const finish=()=>{
    if(signal.aborted||finishing)return;finishing=true;window.clearInterval(timer);
    try{if(recorder.state!=='inactive')recorder.stop()}catch{clear(failure)}finally{release()}
   };
   signal.addEventListener('abort',()=>{window.clearInterval(timer);track.removeEventListener('ended',finish);if(recorder.state!=='inactive')recorder.stop()},{once:true});
   recorder.ondataavailable=e=>{
    if(signal.aborted)return;
    size+=e.data.size;if(size>bytes){clear('Recording exceeded 100 MB. Try a shorter clip.');return}parts.push(e.data);
   };
   recorder.onerror=()=>{if(!signal.aborted)clear(failure)};
   recorder.onstop=()=>{if(!signal.aborted)void processVideo(new Blob(parts,{type:recorder.mimeType||parts[0]?.type}))};
   track.addEventListener('ended',finish);stop.current=finish;
   recorder.start(500);set('recording');const began=performance.now();
   function tick(){const elapsed=(performance.now()-began)/1000;say(`Recording · ${stamp(Math.floor(elapsed)).slice(0,5)} / 02:00`);if(elapsed>=seconds)finish()}
   tick();timer=window.setInterval(tick,250);
  }catch{if(!signal.aborted)clear(failure)}
 }
 async function match(file:File){
  const current=job.current;
  try{
   if(file.size>1000000||!/[.](srt|vtt)$/i.test(file.name))throw Error();
   const cues=subtitles(await file.text());if(!cues.length)throw Error();
   if(current!==job.current)return;
   let matches=0;
   const updated:View[]=[];
   for(const [i,view] of views.entries()){
    let currentView={...view,alternates:[] as View[]};
    updated.push(currentView);
    let lastCaption='';
    for(const frame of [view,...(view.alternates??[])]){
     const cue=cues.find(c=>c.start<=frame.time&&frame.time<c.end)??cues.find(c=>c.start>frame.time&&c.start<Math.min(frame.time+1,views[i+1]?.time??Infinity));
     if(frame===view&&currentView.source==='Edited'){lastCaption=cue?.text??'';continue}
     if(!cue||cue.text===lastCaption){if(frame!==view)currentView.alternates.push(frame);continue}
     if(lastCaption||currentView.source==='Edited'){
      currentView={...frame,alternates:[]};updated.push(currentView);
     }else if(frame!==view)currentView.alternates.push(frame);
     matches++;lastCaption=cue.text;currentView.source='Caption · verify';currentView.text=cue.text;
    }
   }
   show(updated);say(matches?`Matched captions to ${matches} of ${updated.length} screens.`:'No captions matched unedited screens. Check the timing.');
  }catch{if(current===job.current)say('Choose a valid timed SRT or VTT file under 1 MB.')}
 }
 const busy=phase==='processing';
 return <ToolFrame id="tool" label="Screen recording"><div className="composer ss-stack" data-clarity-mask="true" spellCheck={false}>
 {phase==='idle'&&<div className="ss-stack py-2xl text-center"><strong>Share only a test tab. Hide private information and notifications first.</strong>
 <p>No audio · Up to 2 minutes and 100 MB</p>
 <div className="ss-cluster justify-center">{!unsupported&&<PrimaryAction onClick={start}>Start recording</PrimaryAction>}
 <button className={unsupported?'ss-primary':'quiet'} onClick={()=>input.current?.click()}>Import WebM or MP4</button>
 <input hidden ref={input} aria-label="Video file" type="file" accept=".webm,.mp4,video/mp4,video/webm" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file){if(!/\.(webm|mp4)$/i.test(file.name))clear('Import a WebM or MP4 video.');else void processVideo(file)}}}/></div>
 {unsupported&&<p>Screen capture is unavailable here. Import a saved video instead.</p>}</div>}
 {note&&<p role="status">{note}</p>}
 {busy&&<progress aria-label="Find screens and read text" max={1} value={progress}/>}
 {phase!=='idle'&&<div className="ss-cluster">
 {phase==='recording'&&<PrimaryAction onClick={()=>stop.current()}>Stop recording</PrimaryAction>}
 {phase==='review'&&<><PrimaryAction disabled={!views.length||views.some(v=>!v.text.trim())} onClick={()=>{edit(draft(views));say('');set('editing')}}>Edit SOP</PrimaryAction>
 <button onClick={()=>captions.current?.click()}>Import captions (SRT or VTT)</button>
 <input hidden type="file" accept=".srt,.vtt" aria-label="Caption file" ref={captions} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void match(f)}}/></>}
 <button onClick={()=>clear()}>{phase==='review'||doc?'Clear and start over':'Cancel'}</button></div>}
 {doc?<Editor d={doc} change={edit} sample={false}/>:views.map((v,i)=><div key={v.time} className="sample">
 <img src={v.image} alt={`Screen at ${stamp(v.time)}`}/>
 <div className="ss-stack"><label htmlFor={`view-${i}`}><strong>Step {i+1} · {stamp(v.time)}</strong> · {v.source}</label>
 <textarea id={`view-${i}`} rows={4} readOnly={busy} value={v.text} onChange={e=>show(views.map(item=>item===v?{...item,text:e.target.value,source:'Edited'}:item))}/>
 {!busy&&<button onClick={()=>{if(views.length===1)clear();else show(views.filter(item=>item!==v))}}>Delete step {i+1}</button>}</div></div>)}
 </div></ToolFrame>
}
