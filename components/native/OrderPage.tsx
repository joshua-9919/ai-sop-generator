import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool,Section} from '../Layout';
import OrderDemo,{Trial} from './OrderDemo';
import type {NativeRouteProps} from './registry';
export default function OrderPage({content,config,route}:NativeRouteProps){
 const handoff=route.path==='/sop-handoff/';
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="Home Skill">
 <HeroTool title={content.h1} intro={content.heroText}><OrderDemo handoff={handoff}/></HeroTool>
 {handoff?<><Section title="Pass one reviewed version to the next shift"><ol>
 <li>Open the example in <a href="/sop-to-skill/">SOP to Skill</a>. Remove real names, order numbers and confidential details. Review both branches and choose Save to library.</li>
 <li>Sign in to Cloud Workspace and create your own team. In <a href="/skill-library/">My Skill Library</a>, open the sanitized copy. Choose your new team as the upload destination. Check the version before confirming upload. Saving locally alone does not share it.</li>
 <li>Invite a teammate as a Viewer. Pass the invitation privately, never your recovery key. Ask them to open the team version and copy it to their local library. They can reuse it without changing the shared original.</li>
 <li>Ask them to walk through 12 of 12 and 10 of 12. In the second case, listen for a hold, a recount and who gets notified. An Editor can append a corrected version to the shared asset.</li></ol>
 <p>Team Pro approvals are an interest check only. No approval workflow is available.</p></Section>
 <Section band title="Try with a teammate"><p>We’re inviting the first five operations or onboarding teams to test this handoff for free. Participation is optional. Use fictional details only.</p><Trial/><p>Optional: <a href="/contact/">tell us where you got stuck</a>. Don’t send internal procedures, invitations or recovery keys.</p></Section></>:<Section title="What to record before the next shift"><p>Keep the original count alongside the recount. For example, if the pick list says 12 and two bins contain five units each, record 10, not 12. Log the hold and who was notified. This checklist sends no messages and cannot release an order.</p><p>For the full picking and packing process, use the <a href="/templates/ecommerce-order-fulfillment-sop/">ecommerce order fulfillment SOP</a>.</p>
 <h3>Customer support handoff: dry run</h3>
 <p>If a shipment hold puts a promised delivery at risk, use the <a href="/templates/customer-support-escalation-sop/">customer support escalation SOP template</a> to assign the next update.</p>
 <ol>
 <li>Confirm the hold on the fictional order: 10 of 12 units after recount.</li>
 <li>Record who accepted the ticket and when they’ll update the customer. For example, Jordan accepted the ticket and will update the customer by 3 p.m. ET.</li>
 <li>If nobody accepts the ticket, keep it open and ask the duty lead to assign it.</li>
 </ol></Section>}
 </main><SiteFooter config={config}/></>
}
