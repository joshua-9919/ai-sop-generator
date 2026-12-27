import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool} from '../Layout';
import {Generator} from './Generator';
import {End,rich} from './Article';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function HomePage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="Home"><HeroTool title={content.h1} intro={rich(content.heroText)}><Generator home u={uiStringsFor(config.language)}/></HeroTool><div className="ss-grid">{content.sections.slice(0,-1).map(s=><section className="ss-stack" id={s.id} key={s.id}><h2>{s.title}</h2><p>{rich(s.body)}</p><div>{[...(s.steps??[]),...(s.items??[])].map(item=>item.body.includes('/templates/')?<div key={item.title}><h3>{item.title}</h3><p>{rich(item.body)}</p></div>:<details key={item.title}><summary>{item.title}</summary><p>{rich(item.body)}</p></details>)}</div></section>)}</div><End s={content.sections[content.sections.length-1]} content={{...content,ctas:[{...content.ctas[0],label:content.ctas[0]?.label??uiStringsFor(config.language).add}]}}/></main><SiteFooter config={config}/></>}
