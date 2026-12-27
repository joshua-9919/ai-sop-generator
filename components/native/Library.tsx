import ReturnExample from "./ReturnExample";
import {Points} from "../Layout";
import {Article,rich} from './Article';
import {chrome} from '@/lib/ui-strings';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Faq} from '../Layout';
import type {NativeRouteProps} from './registry';
import library from '../../content/library.json';
import Worksheet from './Worksheet';
import {worksheet} from '../../content/templates.json';

function WorksheetGuide(){
  return <>{worksheet.sections.map(({title,intro,rows},index)=><Section key={title} title={title} lead={intro} band={index%2===1}>
    <div className="ss-stack">
      {rows.map(([label,text])=><p key={label}><strong>{label}.</strong> {text}</p>)}
      {index===3 && <a href="/" target="_blank" rel="noopener">Turn your completed notes into an editable eight-section SOP draft</a>}
    </div>
  </Section>)}</>;
}
const url=(t:string[])=>'/templates/'+t[0]+'-sop/';
function Compare(){return <div className="ss-stack"><p><strong>Scribe and IT Glue are trademarks of their respective owners. AI SOP Generator is not affiliated with, sponsored by, or endorsed by them.</strong></p><div className="ss-scroll"><table><thead><tr><th>Decision</th><th>AI SOP Generator</th><th>Scribe</th></tr></thead><tbody>{[
['Input','Paste notes or meeting minutes','Capture an on-screen process'],['Setup','No account or extension','Browser extension for web capture. Registration: Check vendor site.'],['Structure','Eight sections including exceptions and QA','Step-by-step guides with screenshots'],['Export','Markdown, Notion, Word and print to PDF','PDF, HTML and Markdown on Pro.'],['Price','Three free drafts per day. No paid plan.','Free Basic and paid plans. Current rates: Check vendor site.'],['Best fit','Handoffs, decisions and offline steps','Screenshots make it easier to find the exact button in an unfamiliar app.']].map(([key,a,b])=><tr key={key}><th scope="row" className="keep-words">{key}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div><p><a href="https://scribehow.com/pricing">Scribe plan and feature comparison</a></p></div>}
const scopes:Record<string,string>={
 'store-opening-closing':'This procedure covers opening and closing shifts through final verification.',
 'employee-onboarding':'This procedure covers new hires, not internal transfers.',
 'ecommerce-order-fulfillment':'This procedure covers outbound orders, not returns or exchanges.',
 'expense-approval':'This procedure covers reimbursement claims, not requests for a cash advance.',
 'it-incident-response':'This procedure covers unplanned service disruptions, not scheduled maintenance.'
};
function Sample({t}:{t:string[]}){return <div className="ss-stack">{['employee-onboarding','ecommerce-order-fulfillment','store-opening-closing'].includes(t[0])?<Worksheet row={t}/>:(<a className="ss-primary" href={'/?template='+t[0]}>Customize with AI</a>)}<article className="ss-stack"><h2>Purpose</h2><p>{t[3]}.</p><h2>Scope</h2><p>{scopes[t[0]] ?? `From ${t[5].toLowerCase()} through final verification.`} Exclude cases outside the approved workflow.</p><h2>Roles &amp; Responsibilities</h2><p>{t[2]}: perform the steps and record exceptions. [Reviewer]: verify completion.</p><h2>Prerequisites</h2><p>{t[4]}.</p><h2>Numbered Steps</h2><ol>{t.slice(5,9).map(step=><li key={step}>{step}.</li>)}</ol><h2>Exception/Troubleshooting Table</h2><div className="ss-scroll"><table><thead><tr><th>Condition</th><th>Action</th></tr></thead><tbody><tr><td>{t[9]}</td><td>{t[10]}.</td></tr></tbody></table></div><h2>QA Verification Checklist</h2><ul><li>□ {t[11]}</li><li>□ Exceptions documented and reviewed</li></ul><h2>Revision Block</h2><p>[Version] / [Date] / [Reviewer] / [Change summary]</p></article><h2>Before you use this example</h2><p>Adapt to your local requirements. Confirm approvals and recordkeeping rules with the process owner. Avoid {t[12]}.</p></div>}
export default function Library({config,route,content}:NativeRouteProps){const t=library.find(row=>url(row)===route.path);return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="policy"><Section band><div className="ss-stack"><h1>{content.h1}</h1>{route.path==='/templates/'&&<Worksheet/>}<p>{renderCopy(content.heroText)}</p>{route.path==="/scribe-alternative/"&&<p><a href="/">Draft a written procedure in AI SOP Generator</a></p>}</div></Section>{route.path==='/templates/'&&<WorksheetGuide/>}{t&&<Section><Sample t={t}/></Section>}
{t?.[0]==="ecommerce-order-fulfillment"&&<Section><a href="/shipping-discrepancy-checklist/">Check a shipping discrepancy before packing</a></Section>}{route.path==="/templates/"&&<Section><a href="/sop-handoff/">Practice handing off an SOP</a></Section>}
{!t&&route.path!=='/templates/'&&<Section><Compare/></Section>}
{content.sections.map((s,i)=>route.path==="/scribe-alternative/"&&s.id==="decision"?<Section key={s.id} id={s.id} title={s.title} lead={rich(s.body)} band><ReturnExample/>{s.steps&&<Points ordered items={s.steps.map(item=>({title:item.title,text:rich(item.body)}))}/>}</Section>:s.id==='template-cards'?<Section key={s.id} id={s.id} title={s.title} lead={rich(s.body)}><div className="support-grid">{library.map((row,n)=><article className="tier ss-stack" key={row[0]}><h3>{s.items?.[n]?.title||row[1]}</h3><strong>{row[2]}</strong><p>{rich(s.items?.[n]?.body||row[3])}</p><a href={url(row)}>Use this template</a></article>)}</div></Section>:<Article s={s} key={s.id} band={i%2===1}/>)}
{!!content.faq?.length&&<Section title={chrome.faq}><Faq items={content.faq}/></Section>}
<Section><div className="ss-cluster">{t&&<a href="/templates/">All SOP templates</a>}<a href="/">Generate an SOP from notes</a></div></Section></main><SiteFooter config={config}/></>}
function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
