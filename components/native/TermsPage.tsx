import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section} from '../Layout';
import {Article,rich} from './Article';
import type {NativeRouteProps} from './registry';
export default function TermsPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="policy"><Section><h1>{content.h1}</h1><p>{rich(content.heroText)}</p></Section>{content.sections.map((s,i)=><Article key={s.id} s={s} band={!i||i===4}/>)}</main><SiteFooter config={config}/></>}
