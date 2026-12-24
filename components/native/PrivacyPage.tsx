import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section} from '../Layout';
import {Article,rich} from './Article';
import type {NativeRouteProps} from './registry';
export default function PrivacyPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="policy"><Section band><div className="support-grid"><div className="ss-stack"><h1>{content.h1}</h1><p>{rich(content.heroText)}</p></div><nav className="policy-index">{content.sections.map(s=><a key={s.id} href={'#'+s.id}>{s.title}</a>)}</nav></div></Section>{content.sections.map((s,i)=><Article s={s} key={s.id} band={i===3}/>)}</main><SiteFooter config={config}/></>}
