import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Fragment} from 'react';
import {HeroTool, Section} from '../Layout';
import {Generator} from './Generator';
import {Article,End,rich} from './Article';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function HomePage({content,config,route}:NativeRouteProps){return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="Home"><HeroTool className="[&_h1]:text-display" title={content.h1} intro={rich(content.heroText)}><Generator home u={uiStringsFor(config.language)}/></HeroTool>{content.sections.slice(0,-1).map(s=><Fragment key={s.id}>
  <Article s={s}>{s.id === "review" && <figure><img src="/images/handoff.png" loading="lazy" alt="A review checkpoint connects two interrupted runs of procedure steps."/></figure>}</Article>
  {s.id === 'example' && (
    <Section title="How do shift notes become a handoff SOP?">
      <div className="ss-grid">
        <div className="ss-flow">
          <h3>Fictional shift notes</h3>
          <p>At shift end, the support lead lists open tickets and the next action for each. If a ticket has no owner, flag it to the supervisor before handoff.</p>
          <p>Paste these notes into <a href="#tool">Process notes</a> above to try your own draft.</p>
        </div>
        <div className="ss-flow">
          <h3>SOP excerpt after human review</h3>
          <p><strong>Trigger:</strong> End of shift. <strong>Role:</strong> Support lead.</p>
          <ol>
            <li>List all open tickets.</li>
            <li>Record the next action for each ticket.</li>
            <li>If any ticket has no owner, flag it to the supervisor and hold the handoff until someone takes ownership.</li>
          </ol>
          <p><strong>Final check:</strong> Verify that every ticket has an owner and a next action.</p>
          <p><strong>Handoff channel:</strong> Confirm with your team.</p>
        </div>
      </div>
    </Section>
  )}
</Fragment>)}<End s={content.sections[content.sections.length-1]} content={{...content,ctas:[{...content.ctas[0],label:content.ctas[0]?.label??uiStringsFor(config.language).add}]}}/></main><SiteFooter config={config}/></>}
