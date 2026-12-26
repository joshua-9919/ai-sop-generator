'use client';
import {useState} from 'react';
import {api,record,type Space,type Asset} from '@/lib/workspace';
import type {Snapshot} from '@/lib/vault';
export function Upload({value,source}:{value:Snapshot;source:number}){
 const [spaces,set]=useState<Space[]>(),[items,list]=useState<Asset[]>(),[space,choose]=useState(''),[asset,target]=useState(''),[status,say]=useState(''),[busy,wait]=useState(false);
 async function run(job:()=>Promise<void>){wait(true);say('');try{await job()}catch(e){say((e as Error).message)}finally{wait(false)}}
 const dest=spaces?.find(x=>x.id===space),selected=items?.find(i=>i.asset===asset);
 return <div className="ss-stack"><div className="ss-cluster"><button disabled={busy} onClick={()=>run(async()=>{choose('');target('');set(undefined);list(undefined);set((await api('me')).spaces.filter((x:Space)=>x.role!=='Viewer'))})}>Upload to cloud</button><a href="/cloud-workspace/">Cloud Workspace</a></div>
 {spaces&&(!spaces.length?<p>Sign in or create a free account in Cloud Workspace, then return to this saved version.</p>:<><p>Only saved version {source} ({value.name}), including tags and full text, will upload. Unsaved edits stay here. Team members can keep copies.</p>
 <label>Destination<select value={space} disabled={busy} onChange={e=>{const space=e.target.value;choose(space);target('');list(undefined);if(spaces.some(x=>x.id===space)){void record('edit',space);void run(async()=>list((await api('list',{space})).items))}}}><option value="">Choose a library</option>{spaces.map(x=><option key={x.id} value={x.id}>{x.name?`Team: ${x.name} · ${x.id.slice(0,6)}`:'Personal library'}</option>)}</select></label>
 {items&&<><label>Cloud asset<select value={asset} disabled={busy} onChange={e=>target(e.target.value)}><option value="">Create new asset</option>{items.map(i=><option key={i.asset} value={i.asset}>Append to {i.name} · v{i.rev} · {i.asset.slice(0,6)}</option>)}</select></label>
 <button className="ss-primary" disabled={busy} onClick={()=>run(async()=>{const r=await api('upload',{space,asset,rev:selected?.rev||0,value:{name:value.name,tags:value.tags,body:value.body},source});for(const event of ['save',...(r.team?['share']:[])])void record(event,space);say(`Uploaded version ${r.rev} to ${dest?.name||'your personal library'}.`);set(undefined)})}>Confirm upload</button><button disabled={busy} onClick={()=>{set(undefined);say('Upload canceled.')}}>Cancel upload</button></>}</>)}<span role="status">{busy?'Connecting…':status}</span></div>
}
