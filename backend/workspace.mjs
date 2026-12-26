import {eligible,trialEvent} from './events.mjs';
import {pack} from '../lib/vault.ts';
import {schema} from './workspace-schema.mjs';
const random=()=>crypto.randomUUID().replaceAll('-','');
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
const day=86400000;
let ready;
export async function workspace(req,{DB}){
 const url=new URL(req.url),op=url.pathname.slice('/api/workspace/'.length),h=req.headers;
 const reply=(data={},status=200,cookie)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff',...(cookie!==undefined?{'Set-Cookie':`__Host-workspace=${cookie}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${cookie?2592000:0}`}:{})}});
 const fail=(error='Invalid request.',status=400)=>reply({error},status);
 if(req.method!=='POST'||url.search||h.get('origin')!==url.origin||h.get('content-type')!=='application/json')return fail('Same-origin POST required.',403);
 if(!h.get('content-length')||+h.get('content-length')>530000)return fail('Request too large.',413);
 const sql=(q,...args)=>args.length?DB.prepare(q).bind(...args):DB.prepare(q);
 const rows=async(...a)=>(await sql(...a).all()).results;
 const changed=async(...a)=>(await sql(...a).run()).meta.changes>0;
 const now=Date.now();
 try{
 const b=await req.json().catch(()=>null);if(!b||typeof b!=='object')return fail();
 const {space='',asset='',rev=0,member='',name='',key='',role='',sid='',kind=''}=b;
 if(![space,asset,member,name,key,role,sid,kind].every(x=>typeof x==='string'&&x.length<=100)||!Number.isSafeInteger(rev)||rev<0)return fail();
 await (ready??=DB.batch(schema.map(q=>sql(q))).catch(e=>{ready=null;throw e}));
 const sensitive=['create','login','join'].includes(op);
 const bucket=await digest([h.get('cf-connecting-ip'),Math.floor(now/60000),sensitive].join(':'));
 const count=await sql('INSERT INTO ws_limit VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',bucket,now+120000).first();
 if(count.hits>(sensitive?15:200))return fail('Too many requests. Wait a minute.',429);
 if(count.hits===1)await DB.batch(['ws_limit','ws_session','ws_invite'].map(t=>sql(`DELETE FROM ${t} WHERE expires<?`,now)).concat(sql('DELETE FROM ws_metric WHERE stamp<?',now-30*day)));
 const token=await digest(h.get('cookie')?.match(/(?:^|;\s*)__Host-workspace=([0-9a-f]{64})(?:;|$)/)?.[1]||'');
 const session=await sql('SELECT uid FROM ws_session WHERE token=? AND expires>?',token,now).first();
 if(op==='logout'){await changed('DELETE FROM ws_session WHERE token=?',token);return reply({},200,'')}
 if(op==='create'||op==='login'){
 const fresh=op==='create',secret=fresh?random()+random():key,hash=await digest(secret);
 const id=fresh?random():(await sql('SELECT id FROM ws_user WHERE digest=?',hash).first())?.id;
 if(!id)return fail('Invalid recovery key.',401);
 const cookie=random()+random();
 await DB.batch([...(fresh?[sql('INSERT INTO ws_user VALUES(?,?)',id,hash),sql('INSERT INTO ws_space VALUES(?,?,NULL)',id,id)]:[]),sql('DELETE FROM ws_session WHERE token=?',token),sql('INSERT INTO ws_session VALUES(?,?,?)',await digest(cookie),id,now+30*day)]);
 return reply(fresh?{key:secret}:{},200,cookie);
 }
 if(op==='event'){
 if(!['edit','save','open','reuse','share','view','interest'].includes(kind)||!/^[-0-9a-f]{36}$/.test(sid))return fail();
 if(!session)return reply({ok:true,ignored:true});
 }
 if(!session)return op==='me'?reply({spaces:[]}):fail('Sign in again.',401);
 const u=session.uid;
 const access=`SELECT s.id,s.name,CASE WHEN s.owner=? THEN 'Owner' ELSE m.role END role FROM ws_space s LEFT JOIN ws_member m ON s.id=m.space AND m.uid=? WHERE (s.owner=? OR m.uid IS NOT NULL)`;
 if(op==='me')return reply({user:u,spaces:await rows(access+' ORDER BY s.name,s.id',u,u,u)});
 if(op==='erase'){await changed('DELETE FROM ws_user WHERE id=?',u);return reply({},200,'')}
 async function milestone(id,event){
 if(!eligible(req))return;
 try{
 await sql('INSERT OR REPLACE INTO ws_metric VALUES(?,?,?,?)',id,await digest(id+':'+u),event,now).run();
 await trialEvent(DB,event);
 }catch{} // Measurement must never interrupt a successful workspace action.
 }
 if(op==='team'){
 if(!name.trim()||name.length>60||/[<>\x00-\x1f]/.test(name))return fail('Use a short plain team name.');
 const id=random();await changed('INSERT INTO ws_space VALUES(?,?,?)',id,u,name.trim());await milestone(id,'trial_created');return reply({id});
 }
 if(op==='join'){
 const hash=await digest(key);
 const [added]=await DB.batch([sql(`INSERT OR IGNORE INTO ws_member SELECT i.space,?,'Viewer' FROM ws_invite i JOIN ws_space s ON s.id=i.space WHERE i.digest=? AND i.expires>? AND s.owner<>? AND s.name IS NOT NULL RETURNING space`,u,hash,now,u),sql('DELETE FROM ws_invite WHERE digest=? AND changes()=1',hash)]);
 if(added.results.length)await milestone(added.results[0].space,'trial_joined');
 return added.results.length?reply({id:added.results[0].space}):fail('Expired or invalid code, or already a member.');
 }
 const s=space||u,scope=await sql(access+' AND s.id=?',u,u,u,s).first();
 const denied=()=>fail('Access denied. Refresh your workspaces.',403);
 if(!scope)return denied();
 const owner=scope.role==='Owner',team=s!==u;
 const guard=`EXISTS(SELECT 1 FROM (${access}) WHERE id=?)`,args=[u,u,u,s];
 const owned='EXISTS(SELECT 1 FROM ws_space WHERE id=? AND owner=?)';
 if(op==='list'){
 const items=await rows(`SELECT asset,rev,stamp,json_extract(payload,'$.name') name,json_extract(payload,'$.tags') tags FROM ws_version v WHERE space=? AND rev=(SELECT max(rev) FROM ws_version WHERE space=v.space AND asset=v.asset) AND ${guard} ORDER BY stamp DESC`,s,...args);
 return reply({items});
 }
 if(op==='read'||op==='retrieval'){
 const v=await sql(`SELECT payload,rev,stamp FROM ws_version WHERE space=? AND asset=? AND (rev=? OR ?=0) AND ${guard} ORDER BY rev DESC LIMIT 1`,s,asset,rev,rev,...args).first();
 if(v&&team&&eligible(req)){
 const vid=await digest([s,asset,v.rev,v.stamp].join(':'));
 const actor=await digest(s+':'+u);
 const proof=await digest(vid+actor);
 const other=await sql("SELECT 1 FROM ws_metric WHERE space=? AND sid=? AND kind LIKE 'author:%' AND kind<>? AND stamp>=?",s,vid,'author:'+actor,(Math.floor(now/day)-29)*day).first();
 if(other&&op==='read'){
 await changed("INSERT OR REPLACE INTO ws_metric VALUES(?,?,'fetched',?)",s,proof,now);
 await milestone(s,'trial_opened');
 }else if(other&&await changed("DELETE FROM ws_metric WHERE space=? AND sid=? AND kind='fetched' AND stamp>=?",s,proof,now-day))await milestone(s,'trial_reused');
 }
 if(op==='retrieval')return v?reply():denied();
 return v?reply({...JSON.parse(v.payload),rev:v.rev,stamp:v.stamp}):fail('Version unavailable.',404);
 }
 if(op==='upload'){
 if(scope.role==='Viewer')return denied();
 if(Boolean(asset)!==Boolean(rev)||!Number.isSafeInteger(b.source)||b.source<1)return fail();
 let payload;try{payload=JSON.stringify(JSON.parse(pack(b.value,b.source)))}catch{return fail('Invalid version. Check plain text and size.')}
 const id=asset||random();
 const ok=await changed(`INSERT INTO ws_version SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM (${access}) WHERE id=? AND role IN ('Editor','Owner')) AND (SELECT coalesce(max(rev),0) FROM ws_version WHERE space=? AND asset=?)=?`,s,id,rev+1,now,payload,...args,s,id,rev);
 if(ok&&team&&eligible(req))await changed('INSERT OR IGNORE INTO ws_metric VALUES(?,?,?,?)',s,await digest([s,id,rev+1,now].join(':')),'author:'+await digest(s+':'+u),now).catch(()=>{});
 return ok?reply({asset:id,rev:rev+1,team}):fail('Version or access changed. Reopen the upload panel and review the latest version.',409);
 }
 if(op==='event'){
 const metric=target=>sql(`INSERT OR IGNORE INTO ws_metric SELECT ?,?,?,? WHERE ${guard}`,target,Math.floor(now/day)+':'+sid,kind,now,...args);
 await DB.batch(team?[metric(s),metric(u)]:[metric(u)]);return reply();
 }
 if(!owner)return denied();
 if(op==='stats')return reply({totals:await sql(`WITH flags AS (SELECT sid,max(kind='trial_created') created,max(kind='trial_joined') joined,max(kind='trial_opened') retrieved,max(kind='trial_reused') used,max(kind='edit') ed,max(kind='save') sv,max(kind='open') opened,max(kind='reuse') reused,max(kind='share') shared,max(kind='view') seen,max(kind='interest') interested FROM ws_metric WHERE space=? AND stamp>=? AND ${owned} GROUP BY sid) SELECT sum(created) created,sum(joined) joined,sum(retrieved) retrieved,sum(used) used,sum(ed) edits,sum(ed*sv) saves,sum(opened) opens,sum(opened*reused) reuses,sum(opened*shared) shares,sum(seen) views,sum(seen*interested) interests FROM flags`,s,(Math.floor(now/day)-29)*day,s,u).first()});
 if(op==='delete')return await changed(`DELETE FROM ws_version WHERE space=? AND asset=? AND ${owned} AND (SELECT max(rev) FROM ws_version WHERE space=? AND asset=?)=?`,s,asset,s,u,s,asset,rev)?reply():fail('Refresh before deleting.',409);
 if(!team)return denied();
 if(op==='members')return reply({members:await rows(`SELECT uid,role FROM ws_member WHERE space=? AND ${owned}`,s,s,u),invite:await sql(`SELECT expires FROM ws_invite WHERE space=? AND expires>? AND ${owned}`,s,now,s,u).first()});
 if(op==='invite'){
 const code=random();await changed(`INSERT OR REPLACE INTO ws_invite SELECT ?,?,? WHERE ${owned}`,s,await digest(code),now+900000,s,u);return reply({code});
 }
 if(op==='revoke')await changed(`DELETE FROM ws_invite WHERE space=? AND ${owned}`,s,s,u);
 else if(op==='remove')await changed(`DELETE FROM ws_member WHERE space=? AND uid=? AND ${owned}`,s,member,s,u);
 else if(op==='role'&&['Editor','Viewer'].includes(role))await changed(`UPDATE ws_member SET role=? WHERE space=? AND uid=? AND ${owned}`,role,s,member,s,u);
 else if(op==='destroy')await changed('DELETE FROM ws_space WHERE id=? AND owner=?',s,u);
 else return fail();return reply();
 }catch{return fail('Workspace unavailable. Refresh and try again.',503)}
}
