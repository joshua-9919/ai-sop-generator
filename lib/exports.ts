import type {Draft} from './procedure';
import {sop as u} from './ui-strings';
const safe=(s:string)=>s.replace(/\\/g,'\\\\').replace(/</g,'&lt;').replace(/([|`*_[\]])/g,'\\$1').replace(/\r?\n/g,'<br>');
const grid=(labels:string[],rows:string[][])=>[labels,labels.map(()=>'---'),...rows].map(row=>'| '+row.map(safe).join(' | ')+' |').join('\n');
export function markdown(d:Draft,notion=false){
 const content=[...[d.purpose,d.scope,d.roles,d.prerequisites].map(safe),d.steps.map((s,i)=>`${i+1}. ${safe(s)}`).join('\n'),grid(u.columns,d.exceptions),d.checks.map(c=>`- [${c.done?'x':' '}] ${safe(c.text)}`).join('\n'),grid(u.revision,[d.revision])];
 return ['# '+safe(d.title),notion?'**'+safe(d.document_id)+'**':safe(d.document_id),...content.map((s,i)=>`## ${u.headings[i]}\n\n${s}`)].join('\n\n')+'\n';
}
export function download(blob:Blob,extension:string){
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.download='SOP.'+extension;a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export async function word(d:Draft){
 const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,HeadingLevel,WidthType,LevelFormat}=await import('docx').catch(()=>{throw new Error('word-load')});
 const para=(s:string,heading?:typeof HeadingLevel[keyof typeof HeadingLevel])=>new Paragraph({heading,children:s.split(/\r?\n/).map((text,i)=>new TextRun({text,break:i?1:0}))});
 const h=(i:number)=>para(u.headings[i],HeadingLevel.HEADING_2);
 const table=(titles:string[],data:string[][])=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[titles,...data].map((row,i)=>new TableRow({tableHeader:!i,children:row.map(s=>new TableCell({children:[para(s)]}))}))});
 const doc=new Document({numbering:{config:[{reference:'steps',levels:[{level:0,format:LevelFormat.DECIMAL,text:'%1.',style:{paragraph:{indent:{left:500,hanging:360}}}}]}]},sections:[{children:[para(d.title,HeadingLevel.TITLE),para(d.document_id),h(0),para(d.purpose),h(1),para(d.scope),h(2),para(d.roles),h(3),para(d.prerequisites),h(4),...d.steps.map(text=>new Paragraph({text,numbering:{reference:'steps',level:0}})),h(5),table(u.columns,d.exceptions),h(6),...d.checks.map(c=>para((c.done?'☑ ':'☐ ')+c.text)),h(7),table(u.revision,[d.revision])]}]});return Packer.toBlob(doc);
}
