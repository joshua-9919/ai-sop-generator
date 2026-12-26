'use client';
import {useRef, useState} from 'react';
import {worksheet} from '../../content/templates.json';

export default function Worksheet(){
  const [fields,setFields]=useState({blank:worksheet.blank,example:worksheet.example});
  const [mode,setMode]=useState<'blank'|'example'>('blank');
  const [status,setStatus]=useState('');
  const input=useRef<HTMLTextAreaElement>(null);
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
    <p>{worksheet.hint}</p>
    <div className="ss-field">
      <label htmlFor="worksheet">{mode==='blank'?'Your process notes':'Return handoff notes'}</label>
      <div className="ss-field-control"><textarea id="worksheet" ref={input} rows={9} autoComplete="off" spellCheck={false} value={fields[mode]} onChange={e=>{setFields({...fields,[mode]:e.target.value});setStatus('')}}/></div>
    </div>
    <div className="ss-cluster">
      <button type="button" className="ss-primary" disabled={!fields[mode].trim()} onClick={copy}>Copy notes</button>
      <button type="button" className="quiet" onClick={()=>{setMode(mode==='blank'?'example':'blank');setStatus('');input.current?.focus()}}>{mode==='blank'?'Edit return example':'Back to your notes'}</button>
      <a href="/" target="_blank" rel="noopener">Open generator in a new tab</a>
      <a href="#template-cards">Browse six SOP templates</a>
    </div>
    <p role="status">{status || 'Notes stay on this page until you copy them. Save a copy before refreshing or leaving.'}</p>
  </div>;
}
