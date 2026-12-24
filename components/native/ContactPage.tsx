import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section} from '../Layout';
import {Article,rich} from './Article';
import {Message} from './Message';
import {chrome} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
export default function ContactPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main"><Section><div className="support-grid"><div className="ss-stack"><h1>{content.h1}</h1><a href={'mailto:'+chrome.email}>{chrome.email}</a><p>{rich(content.heroText)}</p></div><Message/></div></Section>{content.sections.map((s,i)=><Article s={s} band={!i} key={s.id}/>)}</main><SiteFooter config={config}/></>}
