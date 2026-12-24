'use client';
import {useState,useEffect} from 'react';
import {support as u} from '@/lib/ui-strings';
export function Message(){const [status,set]=useState('');const busy=status===u.sending;
const [subject,setSubject]=useState('');
useEffect(()=>{const plan=new URLSearchParams(location.search).get('plan');
 if(plan==='Pro'||plan==='One-time pack')setSubject(u.wait+': '+plan);
},[]);
return <form className="message ss-stack" method="post" data-shipsite-contact onSubmit={async e=>{e.preventDefault();if(busy)return;const form=e.currentTarget;set(u.sending);try{const r=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});if(r.ok&&(await r.json()).ok){set(u.ok);form.reset()}else set(r.status===429?u.limit:u.error)}catch{set(u.error)}}}><label>{u.name}<input name="name" autoComplete="name" maxLength={100}/></label><label>{u.reply}<input type="email" name="email" required maxLength={254} autoComplete="email"/></label><label>{u.subject}<input name="subject" defaultValue={subject} required maxLength={150}/></label><label>{u.message}<textarea name="message" required maxLength={4000} rows={4}/></label><button className="ss-primary" disabled={busy} aria-busy={busy} type="submit">{busy?u.sending:u.send}</button><p data-shipsite-status role="status" aria-live="polite">{status}</p></form>}
