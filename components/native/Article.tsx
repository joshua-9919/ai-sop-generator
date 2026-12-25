import {Section,Points,Faq,Closing} from '../Layout';
import type {PageSection,PageContent} from '@/lib/content';
import {chrome,support} from '@/lib/ui-strings';
export function rich(text:string){return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((t,i)=>{const m=t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);return m?<a href={m[2]} key={i}>{m[1]}</a>:t})}
export function Article({s,band=false}:{s:PageSection;band?:boolean}){return <Section id={s.id} title={s.title} band={band} lead={rich(s.body)}>{[s.steps,s.items].map((list,i)=>list&&<Points key={i} ordered={!i} items={list.map(item=>({title:item.title,text:rich(item.body)}))}/>)}</Section>}
export function End({s,content}:{s:PageSection;content:PageContent}){return <>{!!content.faq?.length&&<Section title={chrome.faq}><Faq items={content.faq}/></Section>}<Closing id={s.id} title={s.title} line={rich(s.body)} action={<a className="ss-primary" href="#tool">{content.ctas[0]?.label ?? support.home}</a>}/></>}
