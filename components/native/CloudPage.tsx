import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool,Section} from '../Layout';
import Cloud from './Cloud';
import {rich} from './Article';
import type {NativeRouteProps} from './registry';
export default function CloudPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="Home Skill"><HeroTool title={content.h1} intro={rich(content.heroText)}><Cloud/></HeroTool><Section><a href="/sop-handoff/">Practice an SOP handoff with a teammate</a></Section></main><SiteFooter config={config}/></>}
