'use client';
import {record} from '@/lib/workspace';
import {useEffect,useRef,useState} from 'react';
import {ToolFrame} from '../Layout';
import {Upload} from './Upload';
import {Editor} from './Editor';
import {commit,load,pack,unpack,latest,focusKey,explain,type Snapshot,type Item} from '@/lib/vault';
import {convert,serialize,saveSkill} from '@/lib/skill';
const source=(v:Snapshot)=>typeof v.body==='string'?v.body:serialize(v.body);
const date=(t:number)=>new Date(t).toLocaleString('en-US');
function Previews({text}:{text:string}){const data=convert(text);return <div className="ss-stack"><details><summary>SKILL.md preview</summary><pre>{data.skill}</pre></details><details><summary>Prompt preview</summary><pre>{data.prompt}</pre></details></div>}
function Raw({text,edit}:{text:string;edit:(s:string)=>void}){
 const data=text.trim()?convert(text):null;
 const [message,say]=useState(''),[manual,show]=useState('');
 return <div className="ss-stack"><label>SOP text<textarea rows={9} value={text} onChange={e=>{edit(e.target.value);say('');show('')}}/></label>
 {data&&<><div className="ss-cluster"><button onClick={()=>{try{saveSkill(data.skill);void record('reuse');say(`Save SKILL.md in a folder named ${data.name}.`)}catch{say('Download failed. Check browser permissions and retry.')}}}>Download SKILL.md</button><button onClick={async()=>{try{await navigator.clipboard.writeText(data.prompt);void record('reuse');show('');say('Prompt copied.')}catch{show(data.prompt);say('Clipboard unavailable. Select and copy the prompt below.')}}}>Copy prompt</button></div>
 <span role="status">{message}</span>{manual&&<textarea aria-label="Manual prompt copy" readOnly value={manual} onFocus={e=>e.target.select()}/>}
 <p>Remove sensitive details first. Nothing runs automatically.</p><details><summary>SKILL.md preview</summary><pre>{data.skill}</pre></details><details><summary>Prompt preview</summary><pre>{data.prompt}</pre></details></>}
 </div>
}
export default function VaultTool(){
 const teamFile=useRef<HTMLInputElement>(null);
 const [items,list]=useState<Item[]>(),[item,select]=useState<Item>(),[index,pick]=useState(0),[draft,edit]=useState<Snapshot>(),[query,search]=useState('');
 const [incoming,preview]=useState<Awaited<ReturnType<typeof unpack>>>(),[busy,wait]=useState(false),[message,say]=useState(''),[epoch,reset]=useState(0);
 function open(i?:Item,n=i?i.versions.length-1:0){if(i){void record('open');void record('edit')}select(i);pick(n);edit(i?.versions[n]);preview(undefined);say('');reset(x=>x+1)}
 async function refresh(initial=false){try{const all=await load();list(all);if(initial){let id='';try{id=sessionStorage.getItem(focusKey)||'';sessionStorage.removeItem(focusKey)}catch{}if(id)open(all.find(i=>i.id===id))}}catch(e){say(explain(e))}}
 useEffect(()=>{void refresh(true)},[]);
 const saved=item?.versions[index];
 const dirty=draft&&JSON.stringify(draft)!==JSON.stringify(saved);
 function leave(){return !dirty||confirm('Discard unsaved changes?')}
 async function write(v:Snapshot|null,parent?:Item){wait(true);try{
 const result=await commit(v,parent);if(v){void record('edit');void record('save');if(item&&!parent)void record('reuse')}list(old=>[...(v?[result]:[]),...(old||[]).filter(i=>i.id!==result.id)]);open(v?result:undefined);say(v?'Saved in this browser.':'Item deleted.');if(!v)void refresh();
 }catch(e){say(explain(e))}finally{wait(false)}}
 function download(){if(!saved)return;try{const url=URL.createObjectURL(new Blob([pack(saved,index+1)],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`team-skill-v${index+1}.json`;a.click();void record('share');void record('reuse');setTimeout(()=>URL.revokeObjectURL(url),30000)}catch{say('Team file download failed. Check your download settings and retry.')}}
 const matches=items?.filter(i=>{const v=latest(i);return [v.name,v.tags,source(v)].join('\n').toLowerCase().includes(query.trim().toLowerCase())});
 return <ToolFrame><div onInput={()=>say('')} className="ss-stack vault ph-no-capture rr-block fs-exclude" data-clarity-mask="true" data-hj-suppress="true" data-private="true" autoCorrect="off" spellCheck={false}>
 <p>Your library stays in this browser. Only the selected saved version goes to the cloud when you confirm an upload. Clearing site data deletes your library. Download a team file to back up each version you need.</p>
 {message&&<strong role="status">{message}</strong>}
 {draft?<><div className="ss-cluster"><button disabled={busy} onClick={()=>{if(leave()){open();void refresh()}}}>Back to library</button>
 {item&&<label>Version history<select disabled={busy} value={index} onChange={e=>{if(leave())open(item,Number(e.target.value))}}>{item.versions.map((v,i)=><option key={i} value={i}>Version {i+1} · {date(v.time)}</option>)}</select></label>}</div>
 <div className="pair"><label>Name<input autoComplete="off" value={draft.name} maxLength={160} onChange={e=>edit({...draft,name:e.target.value})}/></label><label>Tags (comma separated)<input autoComplete="off" maxLength={500} value={draft.tags} onChange={e=>edit({...draft,tags:e.target.value})}/></label></div>
 <div className="ss-cluster"><button disabled={busy||(!dirty&&!!item&&index<item.versions.length-1)} onClick={()=>write(draft,item)}>{item?'Save new version':'Save to library'}</button>
 {item&&<><button disabled={busy} onClick={()=>write({...draft,name:draft.name.slice(0,152)+' (copy)'})}>Duplicate</button>
 {saved&&index<item.versions.length-1&&<button disabled={busy} onClick={()=>{if(leave())void write(saved,item)}}>Restore as new version</button>}
 <button disabled={busy} onClick={()=>{if(confirm('Delete this item and all its versions permanently?'))void write(null,item)}}>Delete</button></>}</div>
 {saved&&<Upload key={`upload-${epoch}`} value={saved} source={index+1}/>}
 {saved&&<details key={`details-${epoch}`}><summary>Share with team</summary><p>Remove sensitive information first. Only saved version {index+1} ({saved.name}), including its tags, will be shared. Unsaved edits are excluded. Send the file to your teammate to import as an independent copy. No cloud sync or remote revocation.</p><button onClick={download}>Download team file</button></details>}
 {typeof draft.body==='string'?<Raw key={`raw-${epoch}`} text={draft.body} edit={body=>edit({...draft,body})}/>:<><Previews text={source(draft)}/><Editor key={`editor-${epoch}`} library d={draft.body} sample={false} change={body=>edit({...draft,body})}/></>}
 </>:<>
 <div className="ss-cluster"><button className="ss-primary" disabled={busy} onClick={()=>{say('');void record('edit');edit({name:'',tags:'',body:''})}}>Create from text</button><a href="/">Create a structured SOP</a><a href="/cloud-workspace/">Cloud Workspace</a></div>
 <div className="ss-cluster">
  <button type="button" className="ss-secondary" disabled={busy} aria-describedby="team-file-hint" onClick={()=>teamFile.current?.click()}>Import team file</button>
  <span id="team-file-hint">JSON, up to 512 KB</span>
  <input ref={teamFile} hidden style={{display:'none'}} aria-label="Import team file" type="file" accept=".json,application/json" disabled={busy} onChange={async e=>{const f=e.target.files?.[0];if(!f)return;wait(true);say('');e.target.value="";try{preview(await unpack(f))}catch{say(`Invalid team file. ${incoming?"The previous preview is still shown. ":""}Choose a valid plain-text Skill Library JSON export up to 512 KB.`)}finally{wait(false)}}}/>
 </div>
 {incoming&&<section className="ss-stack"><h2>{incoming.name}</h2><p>Version {incoming.version} · {incoming.tags}</p><pre>{source(incoming)}</pre><button disabled={busy} onClick={()=>write(incoming)}>Import as copy</button> <button onClick={()=>preview(undefined)}>Cancel</button></section>}
 {!items?message?<button onClick={()=>{say('');void refresh()}}>Retry</button>:<p>Opening library…</p>:!items.length?<div className="sample"><h2>Your library is empty</h2><p>Choose Create from text to paste a procedure, import a teammate’s file or choose Save to library in any SOP editor. Open an item to edit, save versions or export a Skill and prompt.</p></div>:<>
 <div className="ss-cluster"><label>Search by name, tag or text<input type="search" autoComplete="off" value={query} onChange={e=>search(e.target.value)}/></label><button onClick={()=>search('')}>Clear filters</button></div>
 <h2>Recently updated</h2>{matches?.length?matches.map(i=><div className="sample" key={i.id}><button disabled={busy} onClick={()=>open(i)}>{latest(i).name}</button><p>{latest(i).tags} · Version {i.versions.length} · {date(latest(i).time)}</p></div>):<p>No matching items.</p>}</>}
 </>}
 </div></ToolFrame>
}
