'use client';
import {useEffect,useState,useRef} from 'react';
import {ToolFrame} from '../Layout';
import {api,record,type Space,type Asset} from '@/lib/workspace';
import {commit,focusKey,explain,type Snapshot} from '@/lib/vault';
import {serialize,convert,saveSkill} from '@/lib/skill';

type Member={uid:string;role:string};
type Version=Snapshot & {rev:number;stamp:number;version:number};
type Stats=Record<string,number>;
function Metrics({data,team}:{data:Stats;team:boolean}){
 return <div className="ss-stack"><p>Last 30 UTC dates including today. Each signed-in tab counts once per UTC day per measure. Personal totals include your local and cloud activity; team totals include only activity in that team.</p><p>{team?'Save rate counts sessions that chose this team as the upload destination.':'Save rate counts sessions that entered an editor or draft, or chose an upload destination.'} Only successful saves count toward the rate.</p>
 {[["Save","saves","edits","saves / editing or drafting sessions"],["Reuse","reuses","opens","duplicates, exports or local retrievals / sessions opening saved assets"],["Share","shares","opens","team file downloads or team publications / sessions opening saved assets"],["Team Pro interest","interests","views","opt-ins / visible offers"]].map(([title,n,d,help])=><div key={n}><strong>{title}: {data[d]?`${Math.round(data[n]*100/data[d])}% (${data[n]} / ${data[d]})`:'No data (0 / 0)'}</strong><p>{help}</p></div>)}</div>
}
function Receipt({data:d}:{data:Record<string,number>}){
 const [note,set]=useState('');
 const text=`Team trial · last 30 UTC days including today. Created: ${d.created||0}. Distinct members joining: ${d.joined||0}. Non-uploaders opening: ${d.retrieved||0}. Non-uploaders reusing / opening: ${d.used||0} / ${d.retrieved||0}. Two different members (upload and retrieval): ${d.retrieved?'confirmed':'not observed'}.`;
 return <><h3>Trial progress</h3><p>{text}</p><p>Only tracked team versions uploaded in this window qualify. Reuse requires a local copy or export within a day of opening.</p><button onClick={async()=>{try{await navigator.clipboard.writeText(text);set('Copied. Nothing was sent.')}catch{set('Select and copy the totals above.')}}}>Copy anonymous trial receipt</button><p role="status">{note}</p></>
}
function Interest({space}:{space:string}){
 const ref=useRef<HTMLButtonElement>(null),[status,say]=useState('');
 useEffect(()=>{let visible=false,seen=false;function check(){if(visible&&!document.hidden&&!seen){seen=true;void record('view',space)}}
 const observer=new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.75;check()},{threshold:.75});observer.observe(ref.current!);document.addEventListener('visibilitychange',check);return()=>{observer.disconnect();document.removeEventListener('visibilitychange',check)}},[space]);
 return <div className="sample"><h3>Would Team Pro help?</h3><p>Tell us if you’d like review approvals for shared versions. Interest only. No charge, signup or email.</p><button ref={ref} disabled={!!status} onClick={async()=>{say('Recording…');await record('view',space);say(await record('interest',space)?'Interest recorded. Thank you!':'Unable to record interest. Refresh to retry.')}}>I’m interested in Team Pro</button><p role="status">{status}</p></div>
}
export default function Cloud(){
 const [spaces,setSpaces]=useState<Space[]>([]),[user,setUser]=useState(''),[space,choose]=useState(''),[secret,reveal]=useState(''),[key,input]=useState(''),[name,rename]=useState(''),[join,enter]=useState('');
 const [items,list]=useState<Asset[]>([]),[asset,select]=useState<Asset>(),[version,show]=useState<Version>(),[query,search]=useState(''),[manual,display]=useState(''),[copy,setCopy]=useState('');
 const [members,setMembers]=useState<Member[]>([]),[code,invite]=useState(''),[expiry,expires]=useState(0),[stats,report]=useState<Stats>(),[message,say]=useState(''),[busy,wait]=useState(true);
 const current=spaces.find(x=>x.id===space),owner=current?.role==='Owner';
 function close(){select(undefined);show(undefined);display('');setCopy('')}
 function clear(){close();choose('');list([]);setMembers([]);invite('');expires(0);report(undefined);search('');rename('');enter('');input('')}
 async function run(job:()=>Promise<void>){wait(true);say('');try{await job()}catch(e){say((e as Error).message)}finally{wait(false)}}
 async function refresh(id=''){
 clear();setSpaces([]);setUser('');const me=await api('me');if(!me.user)return;
 setSpaces(me.spaces);setUser(me.user);const next:Space=me.spaces.find((x:Space)=>x.id===id)||me.spaces[0];
 const space=next.id;const result=await api('list',{space});
 if(next.name&&next.role==='Owner'){const m=await api('members',{space});setMembers(m.members);expires(m.invite?.expires||0)}
 choose(space);list(result.items)
 }
 useEffect(()=>{void run(()=>refresh());function restore(e:PageTransitionEvent){if(e.persisted)location.reload()}window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore)},[]);
 async function open(i:Asset,rev=i.rev){close();const result=await api('read',{space,asset:i.asset,rev});select(i);show(result);void record('open',space)}
 async function update(op:string,data:object={}){const result=await api(op,{space,...data});await refresh(result.id||space);if(result.code)invite(result.code)}
 const text=version?(typeof version.body==='string'?version.body:serialize(version.body)):'',output=version?convert(text):null;
 return <ToolFrame><div className="ss-stack vault ph-no-capture rr-block fs-exclude" data-private="true" data-clarity-mask="true" data-hj-suppress="true" autoCorrect="off" spellCheck={false}>
 <div role="status">{busy?'Connecting…':message}</div>
 {secret?<div className="ss-stack"><h2>Save your recovery key now</h2><p>Shown once. Anyone with this key can access your account. Store it in a password manager. We can’t recover a lost key.</p><textarea readOnly rows={3} aria-label="Your recovery key" value={secret} onFocus={e=>e.target.select()}/><div className="ss-cluster"><button onClick={()=>run(async()=>{await navigator.clipboard.writeText(secret);say('Key copied.')})}>Copy recovery key</button><button className="ss-primary" disabled={busy} onClick={()=>{reveal('');void run(()=>refresh())}}>I saved my key</button></div></div>:!user?<>
 <h2>Start a private library</h2><p>Free, no email. Keep the one-time recovery key to sign in on any device.</p>
 <div className="ss-cluster"><button className="ss-primary" disabled={busy} onClick={()=>run(async()=>{input('');reveal((await api('create')).key)})}>Create free account</button><a href="/skill-library/">Stay local</a></div>
 <details><summary>Sign in with a recovery key</summary><label>Recovery key<input type="password" autoComplete="off" maxLength={100} value={key} onChange={e=>input(e.target.value)}/></label><button disabled={busy} onClick={()=>run(async()=>{input('');await api('login',{key:key.trim()});await refresh()})}>Sign in</button></details></>:<>
 <div className="ss-cluster"><label>Library<select value={space} disabled={busy} onChange={e=>run(()=>refresh(e.target.value))}>{spaces.map(s=><option key={s.id} value={s.id}>{s.name?`${s.name} · ${s.id.slice(0,6)} · ${s.role}`:'Personal library'}</option>)}</select></label><button disabled={busy} onClick={()=>run(()=>refresh(space))}>Refresh</button><button disabled={busy} onClick={()=>run(async()=>{await api('logout');clear();setSpaces([]);setUser('')})}>Sign out</button></div>
 <details><summary>Create or join a team</summary><div className="pair"><div><label>Team name<input value={name} autoComplete="off" maxLength={60} onChange={e=>rename(e.target.value)}/></label><button disabled={busy} onClick={()=>run(()=>update('team',{name}))}>Create team</button></div><div><label>Invitation code<input autoComplete="off" maxLength={100} value={join} onChange={e=>enter(e.target.value)}/></label><button disabled={busy} onClick={()=>run(()=>update('join',{key:join.trim()}))}>Join as Viewer</button></div></div></details>
 {current&&<><p>{current.role} · Account {user.slice(0,10)}. {current.role==='Viewer'?'You can read, export and keep local copies.':'To add an asset or append a version, open a saved version in My Skill Library and select Upload to cloud.'}</p>
 {asset&&version&&output?<div className="ss-stack"><div className="ss-cluster"><button disabled={busy} onClick={close}>Back to assets</button><label>Version history<select disabled={busy} value={version.rev} onChange={e=>run(()=>open(asset,+e.target.value))}>{Array.from({length:asset.rev},(_,i)=><option key={i} value={asset.rev-i}>Version {asset.rev-i}</option>)}</select></label></div>
 <h2>{version.name}</h2><p>{version.tags} · Uploaded {new Date(version.stamp).toLocaleString()} from local v{version.version}</p>
 <div className="ss-cluster"><button className="ss-primary" disabled={busy} onClick={()=>run(async()=>{try{const local=await commit(version);setCopy(local.id);void record('reuse',space);if(current?.name&&asset)void api('retrieval',{space,asset:asset.asset,rev:version.rev}).catch(()=>{})}catch(e){say(explain(e))}})}>Copy to local library</button>
 <button onClick={()=>run(async()=>{saveSkill(output.skill);void record('reuse',space);if(current?.name&&asset)void api('retrieval',{space,asset:asset.asset,rev:version.rev}).catch(()=>{});say(`Save SKILL.md in a folder named ${output.name}.`)})}>Download SKILL.md</button><button onClick={()=>run(async()=>{try{await navigator.clipboard.writeText(output.prompt);void record('reuse',space);if(current?.name&&asset)void api('retrieval',{space,asset:asset.asset,rev:version.rev}).catch(()=>{});say('Prompt copied.')}catch{display(output.prompt)}})}>Copy prompt</button></div>
 {copy&&<a href="/skill-library/" onClick={()=>{try{sessionStorage.setItem(focusKey,copy)}catch{}}}>Open saved copy in local editor</a>}{manual&&<label>Clipboard unavailable. Copy manually<textarea readOnly value={manual} onFocus={e=>e.target.select()}/></label>}
 <pre>{text}</pre>{owner&&<div><button disabled={busy} onClick={()=>{if(confirm('Delete this cloud asset and all versions?'))void run(()=>update('delete',{asset:asset.asset,rev:asset.rev}))}}>Delete asset</button></div>}</div>:<>
 {items.length?<><label>Search by name or tag<input type="search" autoComplete="off" value={query} onChange={e=>search(e.target.value)}/></label>{items.filter(i=>(i.name+' '+i.tags).toLowerCase().includes(query.trim().toLowerCase())).map(i=><div className="sample" key={i.asset}><button disabled={busy} onClick={()=>run(()=>open(i))}>{i.name}</button><p>{i.tags} · v{i.rev} · {new Date(i.stamp).toLocaleString()}</p></div>)}</>:<p>No cloud versions here yet.</p>}</>}
 {owner&&current.name&&<details><summary>Members and invitations ({members.length})</summary><div className="ss-stack"><p>Share a single-use code privately. New members can view and copy everything in this team. Editors can also upload and append. Removing access cannot recall copies.</p>
 {code&&<label>One-time code<input readOnly value={code} onFocus={e=>e.target.select()}/></label>}
 {expiry>0&&<p>Code expires {new Date(expiry).toLocaleString()}</p>}<div className="ss-cluster"><button disabled={busy} onClick={()=>run(()=>update('invite'))}>{expiry?'Replace':'Create'} 15-minute invite</button>{!!expiry&&<button disabled={busy} onClick={()=>run(()=>update('revoke'))}>Revoke invite</button>}</div>
 {members.map(m=><div className="ss-cluster" key={m.uid}><label>Account {m.uid.slice(0,10)}<select value={m.role} disabled={busy} onChange={e=>run(()=>update('role',{member:m.uid,role:e.target.value}))}><option>Viewer</option><option>Editor</option></select></label><button disabled={busy} onClick={()=>{if(confirm('Remove this member?'))void run(()=>update('remove',{member:m.uid}))}}>Remove</button></div>)}
 <div><button disabled={busy} onClick={()=>{if(confirm('Delete this team, its assets and membership permanently?'))void run(()=>update('destroy'))}}>Delete team</button></div></div></details>}
 {owner&&<details><summary>Private statistics</summary><button disabled={busy} onClick={()=>run(async()=>report((await api('stats',{space})).totals))}>Load latest rates</button>{stats&&<><Metrics team={!!current?.name} data={stats}/>{current?.name&&<Receipt data={stats}/>}</>}</details>}
 <Interest space={space} key={space}/></>}
 <details><summary>Delete account</summary><p>Deletes your private library, owned teams and memberships on all devices. Local files and contributions to teams owned by others remain.</p><button disabled={busy} onClick={()=>{if(confirm('Permanently delete this account and all teams you own?'))void run(()=>update('erase'))}}>Delete my account</button></details></>}
 <a href="/skill-library/">My Skill Library</a>
 <details><summary>How to move a version between devices</summary><p>Choose Save to library in the editor or converter. For recordings, start with Edit SOP. Open the saved item locally, select one version, choose Upload to cloud, check the destination and confirm. No automatic uploads or media.</p><p>Sign in on the other device with your key. Open a version and copy it to the local library to edit. Save your changes, then upload and choose Append to keep the cloud history. Review the latest version before appending. Team copies cannot be recalled.</p></details>
 </div></ToolFrame>
}
