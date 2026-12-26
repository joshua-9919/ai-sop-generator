'use client';
import {useRef, useState} from 'react';
import {worksheet} from '../../content/templates.json';

export default function Worksheet({row}:{row?:string[]}){
  const initial=row ? [...row.slice(2,9),`If ${row[9]}, ${row[10]}`,`Check: ${row[11]}`].join("\n") : worksheet.example;
  const [fields,setFields]=useState({blank:worksheet.blank,example:initial});
  const [mode,setMode]=useState<'blank'|'example'>('example');
  const [status,setStatus]=useState('');
  const input=useRef<HTMLTextAreaElement>(null);
  function useTemplate(){
    const notes=input.current?.value;
    if(!notes?.trim())return;
    try{
      if((localStorage.getItem('sop:local')||sessionStorage.getItem('sop:working')) && !confirm('Replace your current generator draft with these notes? Saved copies will stay intact.'))return;
      sessionStorage.setItem('sop:handoff',JSON.stringify({notes,template:row?.[0]||'worksheet',from:location.pathname,time:Date.now()}));
      location.assign('/');
    }catch{setStatus('Could not transfer notes. Copy them and open the generator instead.')}
  }
  async function copy(){
    const field=input.current;
    if(!field) return;
    const value=field.value;
    try{
      await navigator.clipboard.writeText(value);
      if(field.value===value) setStatus('Copied. Paste your notes into the generator.');
    }catch{
      if(field.value!==value) return;
      field.select();
      setStatus('Use your device’s Copy command on the selected notes.');
    }
  }
  return <div className="ss-stack" data-clarity-mask="true">
    <p>Edit the notes, then review them in the generator. No sign-up. Only generating a draft counts toward your three free drafts per day.</p>
    <div className="ss-field">
      <label htmlFor="worksheet">{row?row[1]+' notes':mode==='blank'?'Your process notes':'Return handoff notes'}</label>
      <div className="ss-field-control"><textarea id="worksheet" ref={input} rows={9} autoComplete="off" spellCheck={false} value={fields[mode]} onChange={e=>{setFields({...fields,[mode]:e.target.value});setStatus('')}}/></div>
    </div>
    <div className="ss-cluster">
      <button type="button" className="ss-primary" disabled={!fields[mode].trim()} onClick={useTemplate}>Use this template</button>
      <button type="button" className="quiet" onClick={copy}>Copy notes</button>
      {!row && <button type="button" className="quiet" onClick={()=>{setMode(mode==='blank'?'example':'blank');setStatus('');input.current?.focus()}}>{mode==='blank'?'Edit return example':'Edit blank worksheet'}</button>}
      <a href="/" target="_blank" rel="noopener">Open generator in a new tab</a>
      {!row && <a href="#template-cards">Browse six SOP templates</a>}
    </div>
    <p role="status">{status || 'Notes stay in this browser. Save a copy before refreshing or leaving.'}</p>
  </div>;
}
