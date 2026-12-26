import {validate, type Schema} from 'jsonschema';
import {sop} from './ui-strings';
export const empty = {notes:'',title:'',department:'',reader:'',length:'standard',tone:'neutral'};
export type Notes=typeof empty;
export type Draft={title:string;document_id:string;purpose:string;scope:string;roles:string;prerequisites:string;steps:string[];exceptions:string[][];checks:{text:string;done:boolean}[];revision:string[]};
const text={type:'string'};
const object=(properties:Record<string,Schema>):Schema=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const list=(items:Schema,count?:number):Schema=>({type:'array',items,minItems:count??1,...(count===undefined?{}:{maxItems:count})});
const schema=object({title:text,document_id:text,purpose:text,scope:text,roles:text,prerequisites:text,steps:list(text),exceptions:list(list(text,3)),checks:list(object({text,done:{type:'boolean'}})),revision:list(text,3)});
export function valid(d:unknown):d is Draft {return validate(d,schema).valid}
const cap=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
const clean=(s:string)=>s.trim().replace(/^(?:[-*•]+\s*|(?:step\s+)?\d{1,3}[):.]\s+|(?:first|next|then|finally),?\s+)/i,'').trim();
const actor=(s:string)=>s.match(/^((?:the )?[\w'-]+(?: [\w'-]+){0,3}?)\s*(?::|\s+(?:must|should|will|can|is responsible for|handles|checks|records|reviews|sends|contacts|collects|opens|verifies|approves|matches|creates|packs|confirms|updates|notifies|closes|adds|logs|assigns|holds|submits|prepares|inspects|compares|prints|forwards|issues|calls)\b)/i)?.[1];
function assemble(input:Notes,progress?:(done:number,total:number)=>void):Draft{
 const lines=input.notes.split(/\r?\n/).filter(l=>l.trim());
 const steps:string[]=[], checks:string[]=[], pre:string[]=[], roles:string[]=[], exceptions:string[][]=[];
 let owner='',purpose='',scope='',version='',date='',change='',title='',id='',mode='';
 const brief=input.length==='brief',formal=input.tone==='formal';
 const style=(s:string)=>cap(brief||formal?s.replace(/^(?:please |we need to |make sure to |go ahead and )/i,''):s);
 for(const [i,line] of lines.entries()){
   const parts=line.trim().split(/(?<!\bMr|\bMs|\bDr|\be\.g|\bi\.e)(?<=[.!?])\s+|;\s+(?=(?:if|otherwise|else|then|when)\b)/i);
   for(const part of parts){
    let s=clean(part);if(!s)continue;
    const request=s.match(/^write a short SOP for (?:a |an )?([^.!?]+)[.!?]?$/i);if(request){owner=cap(request[1]);roles.push(owner);continue}
    const label=s.match(/^(purpose|goal|objective|scope|department|audience|role[s]?|owner|responsibilities|prerequisites?|requirements?|before you start|materials|steps?|procedure|actions|qa|checks?|verification|acceptance|checklist|version|date|revision|change|title|document[_ ]id|exceptions?|troubleshooting)\s*[:–-]\s*(.*)/i);
    let key=label?.[1].toLowerCase()||mode;
    if(label){s=label[2].trim();mode=s?'':key;if(!s)continue}
    if(/^(purpose|goal|objective)/.test(key)){purpose+=` ${s}`;continue}
    if(/^(department|scope|audience)/.test(key)){scope+=` ${s}`;continue}
    if(key==='title'){title=s;continue}if(key.startsWith('document')){id=s;continue}
    if(/^owner|^role|^responsib/.test(key)){roles.push(s);owner=s.split(/:|\s+[–-]\s+/)[0].replace(/\.$/,'');continue}
    if(/^(date|version|revision|change)$/.test(key)||/^v(?:ersion\s*)?\d+(?:\.\d+)*\b/i.test(s)){
     const v=s.match(/\bv?(\d+(?:\.\d+)+)\b/i),dt=s.match(/\b\d{4}-\d{2}-\d{2}\b/);
     if(key==='date'||dt)date=dt?.[0]||s;if(key==='version'||v)version=v?.[0]||s;
     if(key!=='date'&&key!=='version')change=s;continue
    }
    if(/^(pre|require|before|material)/.test(key)||/^(?:you (?:will )?need |requires? |have .* ready|ensure .* available)/i.test(s)){pre.push(style(s));continue}
    const before=s.match(/^before (.+?),\s*(.+)/i);
    if(before){pre.push(style(before[2]+' before '+before[1]));continue}
    const cond=s.match(/^((?:if|when|unless|in case of)\s+.+?)(?:[,;:]\s*|\s+then\s+|\s+[–-]\s+)(.+)$/i);
    const alt=s.match(/^(otherwise|else)[:,]?\s+(.+)/i);
    const tail=s.match(/^(.+?)\s+((?:if|unless|when) .+)$/i);
    if(cond||alt||tail||/^(if|unless|when|otherwise|else)\b/i.test(s)||/^(exception|trouble)/.test(key)){
      const trigger=cond?.[1]||alt?.[1]||tail?.[2]||s;
      const action=cond?.[2]||alt?.[2]||tail?.[1]||sop.action;
      exceptions.push([cap(trigger),style(action),actor(action)||owner||sop.role]);continue
    }
    const who=actor(s);if(who)roles.push(s);
    if(/^(qa|check|verification|acceptance)/.test(key)||/^(?:(?:\w+ ){0,3}(?:verify|verifies|confirm|confirms|ensure|ensures|double.check|make sure)\b|check that)/i.test(s)){
      checks.push(style(s));continue
    }
    for(const chunk of (input.length==='detailed'?s.split(/,?\s+(?:and )?then\s+|;\s+/i):[s]))if(chunk.trim())steps.push(style(chunk.trim()));
   }
   progress?.(i+1,lines.length)
 }
 const first=steps[0]||checks[0]||purpose.trim()||exceptions[0]?.[0]||sop.process;
 const subject=first.replace(/[.!?]$/,'').split(/\s+/).slice(0,10).join(' ');
 const name=input.title.trim()||title||subject;
 const context=[input.department.trim(),input.reader.trim(),scope.trim()].filter(Boolean);
 const frame=brief?'':formal?sop.formal:sop.standard;
 return {title:name,document_id:id||sop.id,purpose:purpose.trim()||frame+name,scope:context.join(' / ')||sop.scope,
 roles:roles.length?[...new Set(roles)].join('\n'):sop.role+' — '+first,prerequisites:pre.join('\n')||sop.require,
 steps:steps.length?steps:[sop.action],exceptions:exceptions.length?exceptions:[[sop.trigger,sop.action,owner||sop.role]],
 checks:(checks.length?checks:[sop.check]).map(text=>({text,done:false})),revision:[version||sop.version,date||sop.date,change||sop.change]};
}
export function generate(input:Notes,progress?:(done:number,total:number)=>void){
 for(let i=0;i<2;i++){const d=assemble(input,progress);if(valid(d))return d}
 throw Error('invalid_structure')
}
