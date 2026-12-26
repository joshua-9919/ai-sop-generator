import type {Draft} from './procedure';
export type Snapshot={name:string;tags:string;body:string|Draft};
export type Item={id:string;versions:(Snapshot & {time:number})[]};
export const focusKey='skills:selected';
export const limit=512*1024;
const schema='aisopgenerators.skill.v1';
export const failure='Could not access your library. Check browser storage permissions and available space, then retry.';
class Problem extends Error {}
export const explain=(e:unknown)=>e instanceof Problem?e.message:failure;
function requireValue(ok:unknown,message='Invalid team file. Use an unmodified Skill Library JSON export.'):asserts ok {if(!ok)throw new Problem(message)}
function exact(o:unknown,keys:string){const list=keys.split(' ');requireValue(o && typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===list.length&&list.every(k=>Object.prototype.hasOwnProperty.call(o,k)))}
function text(s:string,max=32000){
 requireValue(typeof s==='string'&&s.length<=max,`Use plain text of up to ${max} characters per field.`);
 requireValue(!/(?:iVBORw0KGgo|\/9j\/|R0lGOD|UklGR|GkXfo|SUQz)[A-Za-z0-9+/]{12}/.test(s.replace(/\s/g,''))&& !/(?:<\s*\/?\s*[a-z!]|(?:java|vb)script\s*:|data\s*:[^\s]*[,;]|;base64|[a-z0-9+/]{256}|[\x00-\x08\x0b\x0c\x0e-\x1f])/i.test(s),'Remove HTML, scripts, binary or encoded media. Only plain text is allowed.');
}
function rows(list:unknown[]){requireValue(Array.isArray(list)&&list.length<=300)}
function triple(row:string[]){requireValue(Array.isArray(row)&&row.length===3);row.forEach(s=>text(s))}
export function pack({name,tags,body}:Snapshot,version:number){
 text(name,160);text(tags,500);requireValue(name.trim(),'Enter a name.');
 if(typeof body==='string'){text(body,200000);requireValue(body.trim(),'Enter SOP text before saving.')}else{
 exact(body,'title document_id purpose scope roles prerequisites steps exceptions checks revision');
 for(const s of [body.title,body.document_id,body.purpose,body.scope,body.roles,body.prerequisites])text(s);
 rows(body.steps);body.steps.forEach(s=>text(s));requireValue(body.steps.some(s=>s.trim()),'Add at least one nonempty step.');
 rows(body.exceptions);body.exceptions.forEach(triple);triple(body.revision);
 rows(body.checks);body.checks.forEach(c=>{exact(c,'text done');text(c.text);requireValue(typeof c.done==='boolean')});
 }
 const file=JSON.stringify({schema,version,name,tags,body},null,2);
 requireValue(new Blob([file]).size<=limit,'A version can contain up to 512 KB of JSON.');return file;
}
export async function unpack(file:File){
 requireValue(file.size>0&&file.size<=limit,'Choose a nonempty JSON file up to 512 KB.');
 const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
 const v=JSON.parse(raw,(key,value)=>{requireValue(!['constructor','prototype','__proto__'].includes(key));return value});
 exact(v,'schema version name tags body');requireValue(v.schema===schema&&Number.isSafeInteger(v.version)&&v.version>0);
 pack(v,v.version);return v as Snapshot & {version:number};
}
export const latest=(i:Item)=>i.versions[i.versions.length-1];
// A read and its conditional write share one transaction across tabs.
function transact<T>(write:boolean,run:(store:IDBObjectStore,done:(result:T)=>void,fail:(reason:unknown)=>void)=>void){
 return new Promise<T>((resolve,reject)=>{
 const req=indexedDB.open('sop-skill-library',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('items',{keyPath:'id'});
 req.onerror=()=>reject(req.error);
 req.onsuccess=()=>{const db=req.result;try{
 const tx=db.transaction('items',write?'readwrite':'readonly');let result:T;
 tx.onabort=()=>reject(tx.error);tx.oncomplete=()=>resolve(result);
 run(tx.objectStore('items'),v=>{result=v},e=>{reject(e);tx.abort()});
 }catch(e){reject(e)}finally{db.close()}};
 });
}
export function load(){return transact<Item[]>(false,(store,done)=>{const q=store.getAll();q.onsuccess=()=>done(q.result.sort((a,b)=>latest(b).time-latest(a).time))})}
export async function commit(snapshot:Snapshot|null,item?:Item){
 const value=snapshot&&{name:snapshot.name.trim(),tags:snapshot.tags.trim(),body:snapshot.body};
 if(value){const data=pack(value,1);if(item)requireValue(data!==pack(latest(item),1),'No changes since the latest version.');}
 return transact<Item>(true,(store,done,fail)=>{
 function apply(current:Item){if(!value){store.delete(current.id);done(current);return}
 const next={id:current.id,versions:[...current.versions,{...value,time:Date.now()}]};
 if(item)store.put(next);else store.add(next);done(next)}
 if(!item)return apply({id:crypto.randomUUID(),versions:[]});
 const q=store.get(item.id);q.onsuccess=()=>{try{requireValue(q.result?.versions.length===item.versions.length,'Another tab changed this item. Duplicate your edits or reload before continuing.');apply(q.result)}catch(e){fail(e)}};
 });
}
