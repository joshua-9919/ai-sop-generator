'use client';
import {usePathname} from 'next/navigation';
import type {SiteConfig} from '@/lib/site-config';
import {chrome as c} from '@/lib/ui-strings';
import {Header,Footer} from '../Layout';
type Props={config:SiteConfig;currentPath?:string};
function Brand({config}:{config:SiteConfig}){return <a href="/" className="brand">{config.brandLogo&&<img width="36" height="36" alt="" src={config.brandLogo}/>}{config.brandName}</a>}
export function SiteHeader({config}:Props){
 const currentPath=usePathname()?.replace(/\/$/,'')+'/';
 const contact=config.footerGroups?.flatMap(g=>g.links).find(l=>l.href==='/contact/');
 const links=[...config.nav,...(contact&&!config.nav.some(l=>l.href===contact.href)?[contact]:[])].map(l=><a key={l.href} href={l.href} aria-current={currentPath===l.href?'page':undefined}>{l.label}</a>);
 return <><a className="skip" href="#main">{c.skip}</a><Header brand={<Brand config={config}/>} links={links} menuLabel={c.menu}/></>
}
export function SiteFooter({config}:Props){return <Footer smallprint={<div className="ss-repel"><span>{config.footerNote?.split(c.email)[0]}<a href={'mailto:'+c.email}>{c.email}</a>{config.footerNote?.split(c.email)[1]}</span><a href="https://shipsite.ai">{c.credit}</a></div>}><Brand config={config}/>{(config.footerGroups??[]).map(g=><div key={g.title}><strong>{g.title}</strong>{g.links.map(l=><a key={l.href} href={l.href}>{l.label}</a>)}</div>)}</Footer>}
