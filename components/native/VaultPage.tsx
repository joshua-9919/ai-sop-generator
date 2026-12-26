import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool} from '../Layout';
import VaultTool from './VaultTool';
import {rich} from './Article';
import type {NativeRouteProps} from './registry';
export default function VaultPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="Home Skill"><HeroTool title={content.h1} intro={rich(content.heroText)}><VaultTool/></HeroTool></main><SiteFooter config={config}/></>}
