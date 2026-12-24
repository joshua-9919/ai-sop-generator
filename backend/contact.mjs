const reply=(status,error,headers={})=>Response.json(error?{error}:{ok:true},{status,headers:{'Cache-Control':'no-store',...headers}});
export async function contact(request,env){
 const invalid=()=>reply(400,'invalid_request');
 if(request.method!=='POST'||request.headers.get('Origin')!==new URL(request.url).origin||!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')||Number(request.headers.get('Content-Length'))>24576)return invalid();
 let body;
 try{
 const bytes=await request.arrayBuffer(); if(bytes.byteLength>24576)return invalid();
 body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(!body||typeof body!=='object'||Array.isArray(body))return invalid();
 for(const [key,value] of Object.entries(body)){
 if(!['name','email','subject','message'].includes(key)||typeof value!=='string')return invalid();
 body[key]=value.trim();
 }
 const {name='',email,subject,message}=body;
 if(!email||!subject||!message||name.length>100||email.length>254||subject.length>150||message.length>4000||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2)return invalid();
 }catch{return invalid()}
 try{
 const db=env.DB, now=Math.floor(Date.now()/1000), start=Math.floor(now/600)*600;
 const source=request.headers.get('CF-Connecting-IP')||'unknown';
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${start}:${source}`));
 const digest=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
 await db.prepare('DELETE FROM contact_rate_limits WHERE window_start < ?').bind(start).run();
 const row=await db.prepare('INSERT INTO contact_rate_limits(source_digest,window_start,request_count) VALUES(?,?,1) ON CONFLICT(source_digest,window_start) DO UPDATE SET request_count=request_count+1 RETURNING request_count').bind(digest,start).first();
 if(row.request_count>5)return reply(429,'rate_limited',{'Retry-After':String(start+600-now)});
 const id='msg_'+crypto.randomUUID().replaceAll('-','').slice(0,16);
 await db.prepare('INSERT INTO shipsite_contact_messages(id,path,payload,created_at) VALUES(?,?,?,?)').bind(id,'/contact/',JSON.stringify({name:'',...body}),new Date().toISOString()).run();
 return reply(201);
 }catch{return reply(503,'storage_unavailable')}
}
