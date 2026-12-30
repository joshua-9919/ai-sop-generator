import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool,Section} from '../Layout';
import {Generator} from './Generator';
import {Article,End,rich} from './Article';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function FreeSopGeneratorPage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="FreeSopGenerator"><HeroTool className="[&_h1]:text-display" title={content.h1} intro={rich(content.heroText)}><Generator compactSample u={uiStringsFor(config.language)}/></HeroTool>{content.sections.map((s,i)=>i===content.sections.length-1?<End key={s.id} s={s} content={content}/>:s.id==='related'&&s.body?<Section key={s.id} id={s.id} title={s.title}>
 <div className="ss-scroll"><table aria-labelledby="related-title"><tbody>
 {s.body.split(/(?<=\.) (?=For )/).map((sentence,index)=><tr key={sentence}><th scope="row">{index+1}</th><td>{rich(sentence)}</td></tr>)}
 </tbody></table></div>
 </Section>:<Article key={s.id} s={s} band={i===0}/>)}</main><SiteFooter config={config}/></>}
