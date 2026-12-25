import {chromium,webkit} from 'playwright';
import {parse} from 'yaml';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const {SHIPSITE_URL:url,SHIPSITE_BROWSER:engine='chromium',SHIPSITE_FIXTURES:manifest}=process.env;
const browser=await ({chromium,webkit})[engine].launch();
const report={controls:[],downloads:[],overflow:[],consoleErrors:[],failedRequests:[],realInput:[]};
function check(name,ok,detail=''){report.controls.push({name,ok:!!ok,detail});if(!ok)throw Error(name+': '+detail)}
const notes=`Owner: Dispatch lead
Purpose: Resolve late parcel reports
Before review, collect the tracking code and shipping label.
Open the shipping register. Match the parcel to the latest delivery scan. Record the last known location, then contact the regional carrier.
If tracking is missing, ask the warehouse lead for a new scan.
Verify that the replacement code is visible to support.
Archive the correspondence in the dispatch queue.`;
async function run(width){
 const mobile=width<600,ctx=await browser.newContext({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile});
 const page=await ctx.newPage();page.setDefaultTimeout(12000);
 if(mobile)await page.addInitScript(()=>{delete Navigator.prototype.gpu});
 page.on('console',m=>{if(m.type()==='error'&&!/report.only/i.test(m.text()))report.consoleErrors.push(m.text().slice(0,200))});
 page.on('pageerror',e=>report.consoleErrors.push(e.message));
 const failure=(r,s)=>{if(r.url().startsWith(new URL(url).origin))report.failedRequests.push([r.url(),s])};
 page.on('requestfailed',r=>failure(r,r.failure()?.errorText));page.on('response',r=>{if(r.status()>=400)failure(r,r.status())});
 const $=s=>page.locator(s),button=name=>page.getByRole('button',{name,exact:true}),act=async name=>button(name).click();
 const start=$('[data-tool-action]'),input=$('textarea[data-tool-input=notes]'),editor=$('.editor'),title=$('.manuscript textarea').first();
 async function fits(){const w=await page.evaluate(()=>document.documentElement.scrollWidth);if(w>width)report.overflow.push([page.url(),width,w])}
 // SiteEvents delays delivery by 1.2s to deduplicate. Wait for the actual
 // reports to complete before navigation, especially on mobile WebKit.
 const pending=new Set();
 page.on('request',r=>{if(r.url().endsWith('/api/_site/events'))pending.add(r)});
 page.on('response',response=>{if(response.ok())pending.delete(response.request())});
 page.on('requestfinished',r=>pending.delete(r));
 page.on('requestfailed',r=>pending.delete(r));
 async function settle(){await page.waitForTimeout(1650);await page.waitForLoadState('networkidle');const deadline=Date.now()+10000;while(pending.size&&Date.now()<deadline)await page.waitForTimeout(100);if(pending.size)throw Error('Event delivery timed out')}
 async function go(route){await settle();const r=await page.goto(new URL(route,url).href);await page.waitForTimeout(380);await fits();check(route+' '+width,r.status()===200&&await $('h1').count()===1&&await $('footer a[href="mailto:hello@aisopgenerators.com"]').count()>0,await $('h1').innerText())}
 async function first(sel){const bottom=await $(sel).evaluateAll(els=>Math.max(...els.map(e=>e.getBoundingClientRect().bottom)));check('first screen '+width,bottom>0&&bottom<=(mobile?844:900),sel+' '+Math.round(bottom))}
 async function generate(text){await input.fill(text);await start.click();await editor.waitFor({timeout:480000});await page.waitForTimeout(400);await fits();check('eight sections',await $('.manuscript h3').count()===8);await first('.exports button,.answer>.ss-repel button,.editor h2')}
 async function download(i,expected){const [dl]=await Promise.all([page.waitForEvent('download'),$('.exports button').nth(i).click()]);const file=await dl.path(),b=fs.readFileSync(file),doc=i===0,content=doc?execFileSync('unzip',['-p',file,'word/document.xml']).toString():b.toString();const ok=b.length>300&&content.includes(expected)&&content.includes('Revision Block')&&(doc?b.subarray(0,4).toString('hex')==='504b0304'&&content.includes('w:tbl')&&content.includes('w:numPr'):content.startsWith('# ')&&content.includes('| Trigger |')&&content.includes('- ['));report.downloads.push({name:dl.suggestedFilename(),type:doc?'DOCX':'Markdown',ok,bytes:b.length});check('open '+dl.suggestedFilename(),ok,expected)}
 const source=$('#source'),preview=$('[data-tool-output=skill] pre');let leaked=0,calls=0;
 page.on('request',r=>{if(/PRIVATEZ91/.test(r.url()+(r.postData()||'')))leaked++;if(r.url().endsWith('/api/generate'))calls++});
 if(engine==='chromium')await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:new URL(url).origin});
 async function skillFile(expected){
  const [dl]=await Promise.all([page.waitForEvent('download'),act('Download SKILL.md')]);
  const bytes=fs.readFileSync(await dl.path()),text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const [,yaml,body]=text.match(/^---\n([\s\S]*?)\n---\n\n([\s\S]+)$/)||[];
  const meta=parse(yaml),ok=dl.suggestedFilename()==='SKILL.md'&&text.includes(expected)&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(meta.name)&&meta.name.length<=64&&/^[A-Za-z ]+\.$/.test(meta.description)&&['Task','Inputs','Steps','Stop and exceptions','Verification','Output evidence','read-only','human confirmation'].every(k=>body.includes(k));
  report.downloads.push({name:dl.suggestedFilename(),type:'UTF-8 Markdown',bytes:bytes.length,ok});check('Skill '+width,ok,meta.name);return text;
 }
 async function handoff(){
  const edits=['PrivateZ91 review','PRIVATEZ91 agent\nReviewer','Verify entries\nStore receipt','Missing code','Check archive'];
  for(const [i,el] of [title,$('.manuscript textarea').nth(4),$('.manuscript ol textarea').first(),button('Add exception').locator('..').locator('textarea').first(),button('Add check').locator('..').locator('textarea').first()].entries())await el.fill(edits[i]);
  const file=await skillFile(edits[1]);await act('Copy prompt');await page.waitForTimeout(350);
  if(engine==='chromium')check('editor prompt',file.endsWith(await page.evaluate(()=>navigator.clipboard.readText()))&&/copied/i.test(await $('.editor [role=status]').innerText()));
  await settle();await act('Open in SOP to Skill Converter');await preview.first().waitFor();const value=await source.inputValue();
  check('edited handoff '+width,edits.every((e,i)=>value.includes(e)&&(!i||value.indexOf(e)>value.indexOf(edits[i-1])))&&await preview.first().textContent()===file&&await page.evaluate(()=>!sessionStorage.getItem('sop:handoff')&&location.pathname==='/sop-to-skill/'&&!location.search&&!location.hash));await fits();
 }
 await go('/');
 if(!mobile&&engine==='chromium'&&manifest){const m=JSON.parse(fs.readFileSync(manifest,'utf8')),id=m.assignments.find(a=>a.tool==='draft-sop').fixture,f=m.fixtures[id];const text=fs.readFileSync(path.join(process.cwd(),m.dir,f.file),'utf8');const t=Date.now();await generate(text);const values=await $('.manuscript textarea').evaluateAll(els=>els.map(e=>e.value).join(' '));const ok=values.includes('Della')&&values.includes('Jim')&&values.length>text.length*.8;await download(2,'Della');report.realInput.push({tool:'draft-sop',fixtures:[id],ok,finished:true,seconds:(Date.now()-t)/1000,detail:values.length+' characters, Della and Jim'});check('story',ok);await settle();await page.reload();await page.waitForTimeout(400)}
 await first('textarea[data-tool-input=notes],[data-tool-action]');await input.fill('Too short');await start.evaluate(el=>el.click());await $('.composer [role=alert]').waitFor();await input.fill(notes);await act('Try an example');check('sample', (await input.inputValue()).includes('Shipping clerk'));await start.click();await editor.waitFor();await act('Undo example');check('preserve',await input.inputValue()===notes);
 await $('.settings summary').click();for(const [id,val] of Object.entries({title:'Dispatch review',department:'Logistics',reader:'Team lead'}))await $(`[data-tool-input=${id}]`).fill(val);
 for(const [id,val] of Object.entries({length:'detailed',tone:'formal'}))await $(`[data-tool-input=${id}]`).selectOption(val);await $('.settings summary').click();await generate(notes);
 check('settings',await title.inputValue()==='Dispatch review'&&(await $('.manuscript textarea').nth(3).inputValue()).includes('Logistics'));await title.fill('Edited review');await $('.manuscript textarea').nth(1).fill('OPS-34');
 const steps=$('.manuscript ol li'),n=await steps.count();await act('Add step');await steps.last().locator('textarea').fill('Close ticket');await steps.last().getByText('Move up').click();check('move up',await steps.nth(n-1).locator('textarea').inputValue()==='Close ticket');await steps.nth(n-1).getByText('Move down').click();await steps.last().getByText('Remove').click();check('remove',await steps.count()===n);
 for(const name of ['Add exception','Add check']){await act(name);const group=button(name).locator('..');await group.locator('textarea').last().fill('Archive proof');await group.getByText('Remove',{exact:true}).last().click()}
 await $('input[type=checkbox]').first().check();await fits();await download(0,'Edited review');await download(2,'OPS-34');
 for(const i of [1,3]){const b=$('.exports button').nth(i);await b.click();await page.waitForTimeout(350);const manual=$('.editor textarea[readonly]');if(await manual.count()){const md=await manual.inputValue();check('manual clipboard',md.includes('Edited review')&&md.includes('- [x]')&&(i!==3||md.includes('**OPS-34**')))}else check('copy '+i,/copied/i.test(await $('.editor [role=status]').innerText()))}
 await page.evaluate(()=>{window.print=()=>window.printCalled=true});await $('.exports button').nth(4).click();await page.emulateMedia({media:'print'});check('print',await page.evaluate(()=>window.printCalled)&&await $('.print-only h3').count()===8&&await $('.print-only').isVisible()&&!await $('header').isVisible()&&(await $('.print-only').innerText()).includes('Edited review'));if(engine==='chromium'){const pdf=await page.pdf();check('PDF',pdf.toString('ascii',0,4)==='%PDF'&&pdf.length>5000,String(pdf.length))}await page.emulateMedia({media:'screen'});
 await act('Save on this device');await button('Clear saved draft').waitFor();await settle();await page.reload();await act('Open saved draft');check('restore',await title.inputValue()==='Edited review');await act('Clear saved draft');await button('Clear saved draft').waitFor({state:'hidden'});
 await handoff();
 for(const route of ['/free-sop-generator/','/automatic-sop-generator/']){await ctx.clearCookies();await page.evaluate(()=>localStorage.removeItem('sop:count'));await go(route);await first('textarea[data-tool-input=notes],[data-tool-action]');await generate(notes);check('step includes parcel',(await $('.manuscript ol textarea').first().inputValue()).includes('shipping register'));await handoff()}
 await go('/scribe-alternative/');await go('/templates/');
 const urls=await $('main a[href^="/templates/"]').evaluateAll(a=>[...new Set(a.map(x=>x.pathname).filter(p=>p.endsWith('-sop/')))]);check('six templates',urls.length===6);
 for(const path of urls)await go(path);
 await ctx.clearCookies();await page.evaluate(()=>localStorage.removeItem('sop:count'));await settle();await $('a[href^="/?template="]').first().click();await input.waitFor();await page.waitForFunction(()=>document.querySelector('#process-notes')?.value.length>20);await generate(await input.inputValue());await handoff();
 const before=calls;await go('/sop-to-skill/');await first('#source,[data-tool-action]');
 await source.fill('   ');check('blank',await start.getAttribute('aria-disabled')==='true'&&!await preview.count());
 const paste='# 发票复核\n1. 核实收据\n2. PRIVATEZ91 <b>review</b>\n```\n'+notes;
 await source.fill(paste);await act('Use example');check('editable example',(await source.inputValue()).length>100);await source.press('End');await source.press('X');check('sample edit',(await preview.first().textContent()).includes('X'));await act('Undo example');
 check('restore SOP',await source.inputValue()===paste);await first('.skill-actions button,.converter .pair>div:first-child h2');
 const file=await skillFile(paste),prompt=await preview.last().textContent();check('dual previews',file===await preview.first().textContent()&&file.includes("name: 'sop-handoff'")&&file.endsWith(prompt)&&prompt.includes(paste)&&!await $('pre b').count());
 await act('Copy prompt');await page.waitForTimeout(350);if(engine==='chromium')check('clipboard bytes',await page.evaluate(()=>navigator.clipboard.readText())===prompt);
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('denied')}}}));await act('Copy prompt');const manual=$('.converter textarea[readonly]');await manual.focus();check('manual selection',await manual.inputValue()===prompt&&await manual.evaluate(el=>el.selectionEnd-el.selectionStart===el.value.length));await act('Clear');check('clear',!await preview.count()&&!await source.inputValue());await settle();check('local only',calls===before&&leaked===0,`${leaked} leaks, ${calls-before} quota calls`);
 for(const route of ['/terms/','/privacy/','/cookies/','/pricing/'])await go(route);
 check('free only',await $('[data-shipsite-checkout]').count()===0&&!(await $('main').innerText()).includes('Join waitlist'));
 await go('/contact/');
 if(!mobile){await $('[name=name]').fill('Site verification');await $('[name=email]').fill('qa@example.com');await $('[name=subject]').fill('Contact form verification');await $('[name=message]').fill('Automated deployment check only. Please discard without replying.');await $('form button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('[data-shipsite-status]').textContent.includes('Message saved'));check('contact',true)}
 await settle();await ctx.close();
}
try{await run(1440);await run(390);if(engine==='chromium')await run(375)}catch(e){console.error(e);process.exitCode=1}finally{await browser.close();if(report.consoleErrors.length||report.failedRequests.length||report.overflow.length)process.exitCode=1;console.log('VERIFY_LIVE '+JSON.stringify(report))}
