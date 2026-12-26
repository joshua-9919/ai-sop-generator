'use client';
import SaveToLibrary from './SaveToLibrary';
import {convert,serialize,transfer,saveSkill} from '@/lib/skill';
import {skillText as sk} from '@/lib/ui-strings';
import {track} from '../../lib/shipsite-events';
import {useState} from 'react';
import type {Draft} from '@/lib/procedure';
import {sop as u,editorText as e} from '@/lib/ui-strings';
import {markdown,word,download} from '@/lib/exports';

export function Paper({d}:{d:Draft}){
 const table=(labels:string[],rows:string[][])=><table><thead><tr>{labels.map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((text,j)=><td key={j}>{text}</td>)}</tr>)}</tbody></table>;
 const parts=[d.purpose,d.scope,d.roles,d.prerequisites].map(text=><p>{text}</p>);
 parts.push(<ol>{d.steps.map((text,i)=><li key={i}>{text}</li>)}</ol>,table(u.columns,d.exceptions),<ul>{d.checks.map((c,i)=><li key={i}>{c.done?'☑ ':'☐ '}{c.text}</li>)}</ul>,table(u.revision,[d.revision]));
 return <div className="paper ss-stack"><h2>{d.title}</h2><p>{d.document_id}</p>{parts.map((body,i)=><div key={i}><h3>{u.headings[i]}</h3>{body}</div>)}</div>
}
export function Editor({d,change,sample,template,library}:{library?:boolean,template?:string,d:Draft,change:(next:Draft)=>void,sample:boolean}){
 const [prev,setPrev]=useState<Draft>();const [busy,setBusy]=useState(false);const [status,msg]=useState('');const [manual,setManual]=useState('');
 function update(patch:Partial<Draft>){setPrev(d);change({...d,...patch});msg('');setManual('')}
 async function out(kind:string){msg('');setManual('');const source=serialize(d);const md=kind===sk.copy?convert(source).prompt:markdown(d,kind===e.notion);try{
 function exported(format:string,action:string){
   if(!sample)track('export',{format,action,moment:action+'_'+format,...(template?{tool:template}:{})});
 }
 if(kind===sk.open){transfer(source,sample);return}
 if(kind===sk.download){const {skill,name}=convert(source);saveSkill(skill);msg(`${e.download} ${sk.folder} ${name}.`);exported('skill','download');return}
 if(kind===sk.copy){await navigator.clipboard.writeText(md);exported('prompt','copy');msg(e.copied);return}
 if(kind===e.print){window.print();exported('pdf','print');return}
 if(kind===e.copy||kind===e.notion){await navigator.clipboard.writeText(md);exported(kind===e.notion?'notion':'markdown','copy');msg(e.copied);return}
 if(kind===e.word){setBusy(true);msg(e.preparing);download(await word(d),'docx')}else download(new Blob([md],{type:'text/markdown;charset=utf-8'}),'md');exported(kind===e.word?'docx':'markdown','download');msg(e.download)
 }catch(cause){if(kind===sk.open)msg(sk.transferError);else if(kind===sk.download)msg(sk.fail);else if(cause instanceof Error && cause.message==='word-load')msg('The Word exporter could not load. Check your connection and retry Download Word.');else if(kind===sk.copy||kind===e.copy||kind===e.notion){msg(e.copyFail);setManual(md)}else msg(e.fail)}finally{setBusy(false)}}
 function area(name:string,value:string,apply:(s:string)=>void){return <textarea aria-label={name} rows={Math.min(8,Math.ceil(value.length/64)+1)} value={value} onChange={ev=>apply(ev.target.value)}/>}
 const heading=(i:number)=><h3>{u.headings[i]}</h3>;
 const row=(labels:string[],values:string[],apply:(next:string[])=>void,index:number)=><div className="cells">{labels.map((label,i)=><label key={i}>{label}{area(`${label} ${index+1}`,values[i],value=>apply(values.map((s,k)=>i===k?value:s)))}</label>)}</div>;
 return <article data-tool-output="draft" className="ss-stack editor" data-clarity-mask="true">
 <div className="ss-repel"><h2>{sample?e.sample:e.draft}</h2>{prev&&<button onClick={()=>{change(prev);setPrev(undefined);msg('');setManual('')}}>{e.undo}</button>}</div>
 <p>{e.review}</p>
 <div className="ss-cluster exports">{!library&&<SaveToLibrary value={d}/>}{[e.word,e.copy,e.md,e.notion,e.print,sk.download,sk.copy].map(k=><button key={k} aria-busy={k===e.word&&busy} disabled={busy} onClick={()=>out(k)}>{k}</button>)}</div>
 <button className="quiet" onClick={()=>out(sk.open)}>{sk.open}</button><small>{sk.hint}</small>
 <div role="status">{status}</div>{manual&&<textarea readOnly aria-label={e.copy} value={manual} onFocus={ev=>ev.currentTarget.select()}/>}
 <div className="ss-stack manuscript">
 <div className="draft-sections ss-switcher"><div className="draft-meta">
 <div className="pair">{(['title','document_id'] as const).map(key=><label key={key}>{key==='title'?e.title:e.id}<textarea rows={2} value={d[key]} onChange={ev=>update({[key]:ev.target.value})}/></label>)}</div>
 <div className="pair">{(['purpose','scope','roles','prerequisites'] as const).map((key,i)=><div key={key}>{heading(i)}{area(u.headings[i],d[key],s=>update({[key]:s}))}</div>)}</div>
 </div><div>{heading(4)}<ol>{d.steps.map((s,i)=>{const move=(to:number)=>{const steps=[...d.steps];steps.splice(i,1);steps.splice(to,0,s);update({steps})};return <li key={i}>{area(`${e.step} ${i+1}`,s,value=>update({steps:d.steps.map((t,k)=>i===k?value:t)}))}<div className="ss-cluster"><button disabled={!i} onClick={()=>move(i-1)}>{e.up}</button><button disabled={i===d.steps.length-1} onClick={()=>move(i+1)}>{e.down}</button><button disabled={d.steps.length===1} onClick={()=>update({steps:d.steps.filter((_,k)=>k!==i)})}>{e.remove}</button></div></li>})}</ol><button onClick={()=>update({steps:[...d.steps,'']})}>{e.addStep}</button></div></div>
 <div>{heading(5)}{d.exceptions.map((r,i)=><div key={i}>{row(u.columns,r,next=>update({exceptions:d.exceptions.map((item,k)=>k===i?next:item)}),i)}<button disabled={d.exceptions.length===1} onClick={()=>update({exceptions:d.exceptions.filter((_,k)=>i!==k)})}>{e.remove}</button></div>)}<button onClick={()=>update({exceptions:[...d.exceptions,['','','']]})}>{e.addRow}</button></div>
 <div>{heading(6)}{d.checks.map((c,i)=>{const edit=(text:string,done:boolean)=>update({checks:d.checks.map((a,k)=>k===i?{text,done}:a)});return <div key={i}><label><input type="checkbox" checked={c.done} onChange={ev=>edit(c.text,ev.target.checked)}/>{e.done}</label>{area(`${e.check} ${i+1}`,c.text,text=>edit(text,c.done))}<button disabled={d.checks.length===1} onClick={()=>update({checks:d.checks.filter((_,k)=>i!==k)})}>{e.remove}</button></div>})}<button onClick={()=>update({checks:[...d.checks,{text:'',done:false}]})}>{e.addCheck}</button></div>
 <div>{heading(7)}{row(u.revision,d.revision,next=>update({revision:next}),0)}</div>
 </div>{!sample&&<a href="/contact/">{e.feedback}</a>}
 <div className="print-only"><Paper d={d}/></div></article>
}
