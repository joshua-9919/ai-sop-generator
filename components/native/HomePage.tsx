import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool} from '../Layout';
import {Generator} from './Generator';
import {Article,End,rich} from './Article';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function HomePage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="Home"><HeroTool title={content.h1} intro={rich(content.heroText)}><Generator home u={uiStringsFor(config.language)}/></HeroTool>{content.sections.slice(0,-1).map(s=><Article key={s.id} s={s}/>)}<End s={content.sections[content.sections.length-1]} content={{...content,ctas:[{...content.ctas[0],label:content.ctas[0]?.label??uiStringsFor(config.language).add}]}}/></main><SiteFooter config={config}/></>}
