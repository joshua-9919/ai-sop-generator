export function eligible(req){
 const ua=req.headers.get('user-agent')||'';
 return !!ua&&!/bot|crawler|spider|headless|test|playwright|lighthouse|curl|wget|probe|preview|monitor/i.test(ua)&&!req.headers.has('x-shipsite-test')&&!req.headers.has('x-automation')&&!req.cf?.botManagement?.verifiedBot;
}
export async function trialEvent(DB,name){
 if(!['trial_click','trial_created','trial_joined','trial_opened','trial_reused'].includes(name))return;
 const path=name==='trial_click'?'/sop-handoff/':'/cloud-workspace/';
 await DB.prepare('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)').bind('evt_'+crypto.randomUUID().replaceAll('-','').slice(0,16),name,path,'{}',new Date().toISOString(),'').run();
}
const counts=new Map();
export async function events(request,env){
 const reject=status=>Response.json({error:'event_rejected'},{status});
 if(request.method!=='POST')return reject(405);
 if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return reject(403);
 const minute=Math.floor(Date.now()/60000);
 const visitor=request.headers.get('x-shipsite-qa-visit')||request.headers.get('CF-Connecting-IP')||'local';
 if(counts.size>5000)counts.clear();
 const last=counts.get(visitor);
 const count=last?.minute===minute?last.count+1:1;
 counts.set(visitor,{minute,count});if(count>120)return reject(429);
 try{
 const raw=await request.text(); if(raw.length>4096)return reject(413);
 const data=JSON.parse(raw),{name,path}=data;
 if(typeof name!=='string'||!/^([a-z][a-z0-9_]{1,39})$/.test(name)||['purchase','refund','checkout_started','checkout_completed'].includes(name)||typeof path!=='string'||!/^\/[a-z0-9\/-]{0,180}$/.test(path))return reject(400);
 if(name.startsWith('trial_')){
 if(name!=='trial_click'||path!=='/sop-handoff/')return reject(400);
 if(eligible(request))await trialEvent(env.DB,name);
 return Response.json({ok:true});
 }
 const props={};
 if(name==='page_view' && data.props?.entrance===true)props.entrance=true;
 for(const [key,val] of Object.entries(data.props||{})){
 if(!/^(site_version_id|probe|retry|reason|error|tool|tool_id|capability|operation|format|duration_ms|duration|where|source|funnel|moment|offer|variant|experiment|plan|stage|action|product|step)$/.test(key))continue;
 if(['number','boolean'].includes(typeof val)||typeof val==='string'&&/^[a-z0-9_:.\/-]{1,120}$/i.test(val))props[key]=val;
 }
 const id='evt_'+crypto.randomUUID().replaceAll('-','').slice(0,16);
 await env.DB.prepare('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)').bind(id,name,path,JSON.stringify(props),new Date().toISOString(),'').run();
 return Response.json({ok:true});
 }catch(e){return reject(e instanceof SyntaxError?400:503)}
}
