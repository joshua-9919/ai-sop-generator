import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool} from '../Layout';
import {Generator} from './Generator';
import {Article,End,rich} from './Article';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function FreeSopGeneratorPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="FreeSopGenerator"><HeroTool title={content.h1} intro={rich(content.heroText)}><Generator compactSample u={uiStringsFor(config.language)}/></HeroTool>{content.sections.map((s,i)=>i===content.sections.length-1?<End key={s.id} s={s} content={content}/>:<Article key={s.id} s={s} band={i===0}/>)}</main><SiteFooter config={config}/></>}
