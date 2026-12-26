import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool,Section} from '../Layout';
import SkillTool from './SkillTool';
import {Article,End,rich} from './Article';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function SkillPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="Home Skill"><HeroTool title={content.h1} intro={rich(content.heroText)}><SkillTool/></HeroTool><Section><a href="/sop-handoff/">Practice an SOP handoff with a teammate</a></Section>{content.sections.map((s,i)=>i===content.sections.length-1?<End key={s.id} s={s} content={content}/>:<Article key={s.id} s={s} band={i===1||i===4}/>)}</main><SiteFooter config={config}/></>}
