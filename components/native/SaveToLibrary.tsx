'use client';
import {record} from '@/lib/workspace';
import {useState,useEffect} from 'react';
import {commit,explain,focusKey,type Snapshot} from '@/lib/vault';
export default function SaveToLibrary({value}:{value:Snapshot['body']}){
 const [busy,set]=useState(false),[last,saved]=useState<{id:string;body:Snapshot['body']}>(),[error,msg]=useState('');
 useEffect(()=>{void record('edit')},[]);
 async function save(){set(true);msg('');try{
 const title=typeof value==='string'?value.trim().split('\n')[0].replace(/^#+\s*/,''):value.title;
 if(last&&JSON.stringify(last.body)===JSON.stringify(value)){msg('Already saved. Open the item to manage versions.');return}
 const item=await commit({name:title.trim().slice(0,160)||'Untitled SOP',tags:'',body:value});void record('save');saved({id:item.id,body:value});
 }catch(e){msg(explain(e))}finally{set(false)}}
 return <><button disabled={busy} onClick={save}>Save to library</button>{last&&<a href="/skill-library/" onClick={()=>{try{sessionStorage.setItem(focusKey,last.id)}catch{}}}>Open saved item</a>}{error&&<span role="alert">{error}</span>}</>
}
