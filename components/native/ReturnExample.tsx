'use client';
import {useState} from 'react';

const raw = 'Open TEST-42. Select item B of two. Open history. Reopen history. Refund R7 pending for B. Discount allocation unclear. Stop and ask billing to verify R7 before any refund.';
const checked = `TEST-42 — item B only. Leave item A unchanged.
Check payment history for B once. Refund R7 is pending. Stop. Do not issue another refund.
Ask billing to verify whether R7 settled and record the answer against R7.
Discount allocation and approver: unknown. No refund is authorized by these notes.`;

export default function ReturnExample(){
  const [notes,setNotes]=useState(checked);
  const [error,setError]=useState('');
  function transfer(){
    if(!notes.trim()) return;
    try{
      if((localStorage.getItem('sop:local')||sessionStorage.getItem('sop:working')) && !confirm('Replace your current generator draft with these notes? Saved copies will stay intact.'))return;
      sessionStorage.setItem('sop:handoff',JSON.stringify({notes,template:'scribe-alternative',from:location.pathname,time:Date.now()}));
      location.assign('/');
    }catch{setError('Transfer unavailable. Copy the handoff and paste it into the generator.')}
  }
  return <div className="ss-stack">
    <p>For fictional order TEST-42, the next agent has to decide whether to issue a refund. Read the raw actions first, then compare them with the handoff. We checked the starting text by hand against the notes. This is a written example, not a recording or a generated result.</p>
    <figure className="pair">
      <div className="manuscript ss-stack"><strong>Raw actions and observations</strong><p>{raw}</p><p>Notice the two visits to history. What changed between them?</p></div>
      <div className="manuscript" data-clarity-mask="true"><label htmlFor="return-notes"><strong>Written handoff · editable</strong></label>
        <textarea className="ss-field-control" id="return-notes" rows={10} value={notes} onChange={e=>{setNotes(e.target.value);setError('')}}/>
        <button className="ss-primary" type="button" disabled={!notes.trim()} onClick={transfer}>Use handoff in generator</button>
        {error&&<p role="alert">{error} <a href="/">Open generator</a></p>}
      </div>
    </figure>
    <p>Use fictional details as you edit. Only the written handoff moves to the generator in this tab. Nothing runs until you choose Generate SOP. Copy your edits before leaving if you want to keep a separate version.</p>
    <h3>What the recording shows</h3>
    <p>Imagine watching the agent open the order. Seeing which row they select would help a new hire distinguish the order total from the amount for B. If the two rows look alike, that moment is worth showing in a screen guide. A sentence like “select the correct item” leaves the reader to work out which one.</p>
    <p>Now consider the second visit to history. The notes mention no intervening payment, new reference or status change. We wrote one history check because both visits serve the same purpose here. Writing “close and reopen history” could teach someone to expect a refresh to confirm settlement.</p>
    <p>Keep two checks when they answer different questions. For example, the first might establish what was pending when the customer called. A later check after billing replies might establish what actually settled. Give that second check a trigger so the agent knows when to come back.</p>
    <h3>What the next agent needs in writing</h3>
    <p>Start with the limit on the work. “Return TEST-42” sounds like the entire order is coming back. “Item B only” still makes sense if someone copies the first line into a ticket subject and the rest of the message disappears from the queue view.</p>
    <p>Keep the refund reference next to the instruction to stop. A teammate looking at several transactions can then match the warning to the right entry. “Refund pending” alone might refer to an unrelated adjustment on item A.</p>
    <figure className="manuscript ss-stack"><figcaption><strong>What to ask billing</strong></figcaption><p>“Can you confirm whether refund R7 for item B on TEST-42 settled? Please include the transaction reference and status in your reply. I’ve put any further refund on hold.”</p></figure>
    <p>That question asks for evidence, not permission. Even if billing reports that R7 failed, the notes still don’t say how much of the discount belongs to B. Splitting it in half assumes the promotion applied equally to both items. Look for the original discount breakdown before proposing an amount.</p>
    <h3>Check the handoff before you draft</h3>
    <p>Try changing “pending” to “settled” in the editable example. Read the very next sentence aloud. Asking billing whether the refund settled now sounds out of date. If you have proof, replace that question with a request to match the settled transaction to B and document the amount. If you don’t, restore “pending.”</p>
    <p>For a reusable procedure, change TEST-42 and R7 into fields for the order and refund references. Keep the filled version as a training case. Have a teammate run these two checks without looking at the raw actions:</p>
  </div>;
}
