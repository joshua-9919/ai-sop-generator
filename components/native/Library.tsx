import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Faq} from '../Layout';
import type {NativeRouteProps} from './registry';
import library from '../../content/library.json';
const url=(t:string[])=>'/templates/'+t[0]+'-sop/';
function Compare(){return <div className="ss-stack"><p><strong>Scribe and IT Glue are trademarks of their respective owners. AI SOP Generator is not affiliated with, sponsored by, or endorsed by them.</strong></p><div className="ss-scroll"><table><thead><tr><th>Decision</th><th>AI SOP Generator</th><th>Scribe</th></tr></thead><tbody>{[
['Input','Paste notes or meeting minutes','Capture an on-screen process'],['Setup','No account or extension','Browser extension for web capture. Registration: Check vendor site.'],['Structure','Eight sections including exceptions and QA','Step-by-step guides with screenshots'],['Export','Markdown, Notion, Word and print to PDF','PDF on Pro. Other formats: Check vendor site.'],['Price','Three free drafts per day. Pro waitlist only.','Free Basic and paid plans. Current rates: Check vendor site.'],['Best fit','Handoffs, decisions and offline steps','Screenshots make it easier to find the exact button in an unfamiliar app.']].map(([key,a,b])=><tr key={key}><th scope="row">{key}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div><p>Last checked: 2026-12-25 · <a href="https://scribehow.com/pricing">Scribe plan and feature comparison</a></p><h2>FAQ</h2><p>Can I replace IT Glue with this tool? No, this editor drafts procedures rather than hosting an IT documentation system.</p><a href="/">Generate an SOP from notes</a></div>}
function Sample({t}:{t:string[]}){const i=library.indexOf(t);return <div className="ss-stack"><a href={'/?template='+t[0]}>Customize with AI</a><article className="ss-stack"><h2>Purpose</h2><p>{t[3]}.</p><h2>Scope</h2><p>From {t[5].toLowerCase()} through final verification. Exclude cases outside the approved workflow.</p><h2>Roles &amp; Responsibilities</h2><p>{t[2]}: perform the steps and record exceptions. [Reviewer]: verify completion.</p><h2>Prerequisites</h2><p>{t[4]}.</p><h2>Numbered Steps</h2><ol>{t.slice(5,9).map(step=><li key={step}>{step}.</li>)}</ol><h2>Exception/Troubleshooting Table</h2><div className="ss-scroll"><table><thead><tr><th>Condition</th><th>Action</th></tr></thead><tbody><tr><td>{t[9]}</td><td>{t[10]}.</td></tr></tbody></table></div><h2>QA Verification Checklist</h2><ul><li>□ {t[11]}</li><li>□ Exceptions documented and reviewed</li></ul><h2>Revision Block</h2><p>[Version] · [Date] · [Reviewer] · [Change summary]</p></article><h2>Before you use this example</h2><p>Adapt to your local requirements. Confirm approvals and recordkeeping rules with the process owner. Avoid {t[12]}.</p><Faq items={[{question:'Who should test the draft?',answer:`Ask a ${t[2]} to walk through it without coaching.`},{question:'What if the normal path fails?',answer:`${t[9]}: ${t[10]}. Record who resolves it.`},{question:'What belongs in the sign-off?',answer:`Confirm this outcome: ${t[11]}. Add the reviewer and date.`}]}/><h2>Related procedures</h2>{[1,2].map(n=>{const r=library[(i+n)%library.length];return <a key={n} href={url(r)}>{r[1]} SOP</a>})}<a href="/templates/">All SOP templates</a><a href="/">Start with blank notes</a></div>}
export default function Library({config,route,content}:NativeRouteProps){const t=library.find(row=>url(row)===route.path);return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="policy"><Section band><div className="ss-stack"><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p></div></Section><Section>{t?<Sample t={t}/>:route.path==='/templates/'?<div className="support-grid">{library.map(row=><article className="tier ss-stack" key={row[0]}><h2>{row[1]}</h2><strong>{row[2]}</strong><p>{row[3]}.</p><a href={url(row)}>Use this template</a></article>)}</div>:<Compare/>}</Section></main><SiteFooter config={config}/></>}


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
