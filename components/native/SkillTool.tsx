'use client';
import SaveToLibrary from './SaveToLibrary';
import {useState,useEffect,useRef} from 'react';
import {ToolFrame,PrimaryAction} from '../Layout';
import {convert,receive,saveSkill} from '@/lib/skill';
import {editorText as e,skillText as u,sop} from '@/lib/ui-strings';
import {track} from '@/lib/shipsite-events';
import library from '@/content/library.json';
const t=library.find(v=>v[0]==='customer-support-escalation')!;
const example=['# '+t[1]+' SOP',t[3],sop.headings[2]+': '+t[2],sop.headings[3]+': '+t[4],...t.slice(5,9).map((v,i)=>`${i+1}. ${v}.`),t[9]+': '+t[10]+'.',sop.headings[6]+': '+t[11]+'.'].join('\n');
export default function SkillTool(){
 const [source,set]=useState(''),[backup,keep]=useState<string>(),[status,msg]=useState(''),[manual,show]=useState(false),[sample,mark]=useState(false),[busy,wait]=useState(false);
 const input=useRef<HTMLTextAreaElement>(null),rev=useRef(0);
 const data=source.trim()?convert(source):null;
 function update(v:string,isSample=false,restore=false){rev.current++;show(false);msg('');set(v);mark(isSample);if(v.trim()&&!isSample&&!restore&&(!source.trim()||sample)){track('task_start',{tool:'skill'});track('task_complete',{tool:'skill'})}}
 useEffect(()=>{const draft=receive();if(draft)update(draft.source,draft.sample)},[]);
 function download(){if(!data){msg(u.empty);input.current?.focus();return}try{saveSkill(data.skill);msg(e.download);if(!sample)track('export',{format:'skill',action:'download'})}catch{msg(u.fail)}}
 async function copy(){if(!data||busy)return;const version=rev.current;wait(true);show(false);msg('');try{await navigator.clipboard.writeText(data.prompt);if(version===rev.current)msg(e.copied);if(!sample)track('export',{format:'prompt',action:'copy'})}catch{if(version===rev.current){show(true);msg(e.copyFail)}}finally{wait(false)}}
 const exampleButton=<button className="quiet" aria-controls={!source?"source skill-sample":"source"} data-shipsite-example={backup===undefined?'source':undefined} data-shipsite-sample="true" onClick={()=>{if(backup===undefined){keep(source);update(example,true)}else{update(backup,false,true);keep(undefined)}input.current?.focus()}}>{backup===undefined?u.example:u.undo}</button>;
 return <><a href="/screen-recording-to-sop/">Screen Recording to SOP →</a><ToolFrame id="tool" label={u.source}><div className="ss-stack converter" data-capability="skill" data-operation="tool-spec" data-state={data?'success':'idle'} data-clarity-mask="true" data-shipsite-sample={sample||undefined}>
 <div className="ss-repel"><label htmlFor="source"><strong>{u.source}</strong></label><div className="ss-cluster">{(backup!==undefined||source)&&exampleButton}{source&&<button className="quiet" onClick={()=>{update('');if(!backup)keep(undefined);input.current?.focus()}}>{u.clear}</button>}</div></div>
 <textarea id="source" ref={input} rows={data?5:10} data-tool-input="source" value={source} placeholder={u.placeholder} onChange={ev=>update(ev.target.value,sample)}/>
 <small>{u.hint}</small><div className="skill-actions"><PrimaryAction data-tool-action="skill" data-jtbd-action="skill" aria-disabled={!data} onClick={download}>{data?u.download:u.empty}</PrimaryAction>{data&&<button aria-busy={busy} disabled={busy} onClick={copy}>{u.copy}</button>}{data&&<SaveToLibrary value={source}/>}</div>
 <div role="status">{status}</div>{manual&&data&&<textarea aria-label={u.copy} readOnly value={data.prompt} onFocus={ev=>ev.target.select()}/>}
 {data&&<div data-tool-output="skill" className="ss-stack answer"><small>{u.folder} <strong>{data.name}</strong>.</small><div className="pair">{[data.skill,data.prompt].map((text,i)=><div key={i}><h2>{i?u.prompt:u.skill}</h2><pre tabIndex={0}>{text}</pre></div>)}</div>{!sample&&<a href="/contact/">{e.feedback}</a>}</div>}
 {sample&&backup!==undefined&&<small data-shipsite-example-credit>{u.credit}</small>}
 </div></ToolFrame>
 {!source&&<div className="sample skill-example ss-stack" data-shipsite-sample="true"><div><h2>{u.sample}</h2><p>{example}</p></div><div><div className="ss-repel"><h2>{u.sampleOutput}</h2>{backup===undefined&&exampleButton}</div><pre tabIndex={0}><output id="skill-sample" aria-label={u.sampleOutput} htmlFor="source">{convert(example).skill}</output></pre></div></div>}
 </>
}
