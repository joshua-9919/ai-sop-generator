// Issue a generation allowance without receiving process text. The on-device
// worker assembles and validates the document; no remote model is connected.
export async function allowance(request,env){
 const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return reply(400);
 try{
  const {device,consume}=await request.json();
  if(typeof device!=='string'||! /^[a-f0-9-]{36}$/i.test(device)||typeof consume!=='boolean')return reply(400);
  const day=Math.floor(Date.now()/86400000);
  const ip=request.headers.get('CF-Connecting-IP')||'local';
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${day}:${device}:${ip}`));
  const bucket=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
  const db=env.DB;
  const [,update,read]=await db.batch([
   db.prepare('DELETE FROM daily_drafts WHERE day < ?').bind(day),
   db.prepare(`INSERT INTO daily_drafts(bucket,day,used) VALUES(?,?,?) ON CONFLICT(bucket) DO UPDATE SET used=used+excluded.used WHERE used<3`).bind(bucket,day,Number(consume)),
   db.prepare('SELECT used FROM daily_drafts WHERE bucket=?').bind(bucket)
  ]);
  return reply(consume&&!update.meta.changes?429:200,{left:3-read.results[0].used,reset:(day+1)*86400000});
 }catch{return reply(503)}
}
