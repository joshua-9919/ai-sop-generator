import {sop,skillText as u} from './ui-strings';
import type {Draft} from './procedure';
export function serialize(d:Draft){
 const row=(labels:string[],values:string[])=>labels.map((k,i)=>`${k}: ${values[i]}`).join('\n');
 const sections=[d.purpose,d.scope,d.roles,d.prerequisites,d.steps.map((s,i)=>`${i+1}. ${s}`).join('\n'),d.exceptions.map(v=>row(sop.columns,v)).join('\n\n'),d.checks.map(c=>`- [${c.done?'x':' '}] ${c.text}`).join('\n'),row(sop.revision,d.revision)];
 return ['# '+d.title,d.document_id,...sections.map((v,i)=>`## ${sop.headings[i]}\n${v}`)].join('\n\n');
}
export function convert(source:string){
 const first=source.trimStart().split(/\r?\n/,1)[0].replace(/^title\s*:\s*/i,'');
 const slug=first.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-/,'').slice(0,64).replace(/-$/,'');
 const name=slug&&(/[a-z]/.test(slug)||!/[\u3400-\u9fff]/.test(first))?slug:'sop-handoff';
 let length=3;for(const m of source.matchAll(/`+/g))length=Math.max(length,m[0].length+1);
 const fence='`'.repeat(length);
 const prompt=`${u.instructions}\n\n${fence}text\n${source}\n${fence}\n`;
 const skill=`---\nname: '${name}'\ndescription: '${u.description}'\n---\n\n# SOP handoff\n\n${prompt}`;
 return {name,prompt,skill};
}
export function saveSkill(text:string){
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
 try{const a=document.createElement('a');a.href=url;a.download='SKILL.md';document.body.append(a);try{a.click()}finally{a.remove()}}finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
}
const key='sop:handoff';
export function transfer(source:string,sample:boolean){
 const from=location.pathname;
 sessionStorage.setItem(key,JSON.stringify({source,sample,from,time:Date.now()}));location.assign('/sop-to-skill/');
}
export function receive(){
 try{const text=sessionStorage.getItem(key);sessionStorage.removeItem(key);if(!text)return;
 const v=JSON.parse(text),r=new URL(document.referrer);const age=Date.now()-v.time;
 if(r.origin===location.origin&&r.pathname===v.from&&['/','/automatic-sop-generator/','/free-sop-generator/','/screen-recording-to-sop/','/skill-library/','/sop-handoff/','/shipping-discrepancy-checklist/'].includes(v.from)&&age>=0&&age<60000&&performance.getEntriesByType('navigation').every(n=>(n as PerformanceNavigationTiming).type==='navigate')&&typeof v.source==='string'&&v.source.trim())return {source:v.source as string,sample:v.sample===true};
 }catch{} }
