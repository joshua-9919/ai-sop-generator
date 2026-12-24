import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section} from '../Layout';
import {rich} from './Article';
import type {NativeRouteProps} from './registry';
export default function CookiesPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="policy"><Section band><h1>{content.h1}</h1><p>{rich(content.heroText)}</p></Section><Section><div className="support-grid">{content.sections.map(s=><section className="ss-stack" id={s.id} key={s.id}><h2>{s.title}</h2><p>{rich(s.body)}</p></section>)}</div></Section></main><SiteFooter config={config}/></>}
