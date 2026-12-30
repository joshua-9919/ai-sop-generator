import {Section,Faq,Closing} from '../Layout';
import type {PageSection,PageContent} from '@/lib/content';
import {chrome,support} from '@/lib/ui-strings';
export function rich(text:string){return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((t,i)=>{const m=t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);return m?<a href={m[2]} key={i}>{m[1]}</a>:t})}
export function Article({s,band=false,children}:{children?:React.ReactNode;s:PageSection;band?:boolean}){return <Section id={s.id} title={s.title} band={band} lead={rich(s.body)}><div className="ss-stack">{children}{s.table&&<div className="ss-scroll"><table>{s.table.caption&&<caption>{s.table.caption}</caption>}<thead><tr>{s.table.columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{s.table.rows.map((row,i)=><tr key={i}>{row.cells.map((c,j)=>j===0?<th key={j} scope="row">{rich(c)}</th>:<td key={j}>{rich(c)}</td>)}</tr>)}</tbody></table>{s.table.lastCheckedAt&&<p>Last checked: <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time></p>}</div>}{[s.steps,s.items].map((list,i)=>list&&<div className="ss-scroll" key={i}>
  <table aria-label={s.title}><tbody>{list.map((item,n)=><tr key={n}>
    <th scope="row">{!i && `${n+1}. `}{item.title}</th>
    <td><div className="ss-flow"><p>{rich(item.body)}</p></div></td>
  </tr>)}</tbody></table>
</div>)}</div></Section>}
export function End({s,content}:{s:PageSection;content:PageContent}){return <>{!!content.faq?.length&&<Section title={chrome.faq}><Faq items={content.faq}/></Section>}<Closing id={s.id} title={s.title} line={rich(s.body)} action={<a className="ss-primary" href="#tool">{content.ctas[0]?.label ?? support.home}</a>}/></>}
