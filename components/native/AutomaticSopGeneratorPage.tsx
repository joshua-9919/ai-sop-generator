import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool} from '../Layout';
import {Generator} from './Generator';
import {Article,End,rich} from './Article';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function AutomaticSopGeneratorPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="AutomaticSopGenerator"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'HowTo',name:content.sections[0].title,step:content.sections[0].steps?.map((item,i)=>({'@type':'HowToStep',position:i+1,name:item.title,text:item.body}))}).replace(/</g,'\\u003c')}}/><HeroTool title={content.h1} intro={rich(content.heroText)}><Generator u={uiStringsFor(config.language)}/></HeroTool>{content.sections.map((s,i)=>i===content.sections.length-1?<End key={s.id} s={s} content={content}/>:<Article key={s.id} s={s} band={i===1}/>)}</main><SiteFooter config={config}/></>}
