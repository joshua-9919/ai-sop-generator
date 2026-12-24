import {chromium,webkit} from 'playwright';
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
 page.on('requestfinished',r=>pending.delete(r));
 page.on('requestfailed',r=>pending.delete(r));
 async function settle(){await page.waitForTimeout(1650);await page.waitForLoadState('networkidle');const deadline=Date.now()+10000;while(pending.size&&Date.now()<deadline)await page.waitForTimeout(100);if(pending.size)throw Error('Event delivery timed out')}
 async function go(route){await settle();const r=await page.goto(new URL(route,url).href);await page.waitForTimeout(380);await fits();check(route+' '+width,r.status()===200&&await $('h1').count()===1&&await $('footer a[href="mailto:hello@aisopgenerators.com"]').count()>0,await $('h1').innerText())}
 async function first(sel){const bottom=await $(sel).evaluateAll(els=>Math.max(...els.map(e=>e.getBoundingClientRect().bottom)));check('first screen '+width,bottom>0&&bottom<=(mobile?844:900),sel+' '+Math.round(bottom))}
 async function generate(text){await input.fill(text);await start.click();await editor.waitFor({timeout:480000});await page.waitForTimeout(400);await fits();check('eight sections',await $('.manuscript h3').count()===8);await first('.exports button,.answer>.ss-repel button,.editor h2')}
 async function download(i,expected){const [dl]=await Promise.all([page.waitForEvent('download'),$('.exports button').nth(i).click()]);const file=await dl.path(),b=fs.readFileSync(file),doc=i===0,content=doc?execFileSync('unzip',['-p',file,'word/document.xml']).toString():b.toString();const ok=b.length>300&&content.includes(expected)&&content.includes('Revision Block')&&(doc?b.subarray(0,4).toString('hex')==='504b0304'&&content.includes('w:tbl')&&content.includes('w:numPr'):content.startsWith('# ')&&content.includes('| Trigger |')&&content.includes('- ['));report.downloads.push({name:dl.suggestedFilename(),type:doc?'DOCX':'Markdown',ok,bytes:b.length});check('open '+dl.suggestedFilename(),ok,expected)}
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
 await page.evaluate(()=>{window.print=()=>window.printCalled=true});await $('.exports button').last().click();await page.emulateMedia({media:'print'});check('print',await page.evaluate(()=>window.printCalled)&&await $('.print-only h3').count()===8&&await $('.print-only').isVisible()&&!await $('header').isVisible()&&(await $('.print-only').innerText()).includes('Edited review'));if(engine==='chromium'){const pdf=await page.pdf();check('PDF',pdf.toString('ascii',0,4)==='%PDF'&&pdf.length>5000,String(pdf.length))}await page.emulateMedia({media:'screen'});
 await act('Save on this device');await button('Clear saved draft').waitFor();await settle();await page.reload();await act('Open saved draft');check('restore',await title.inputValue()==='Edited review');await act('Clear saved draft');await button('Clear saved draft').waitFor({state:'hidden'});
 for(const route of ['/free-sop-generator/','/automatic-sop-generator/']){await ctx.clearCookies();await page.evaluate(()=>localStorage.removeItem('sop:count'));await go(route);await first('textarea[data-tool-input=notes],[data-tool-action]');await generate(notes);check('step includes parcel',(await $('.manuscript ol textarea').first().inputValue()).includes('shipping register'))}
 for(const route of ['/terms/','/privacy/','/cookies/','/pricing/'])await go(route);
 await settle();await $('.tier a').nth(1).click();await page.waitForFunction(()=>document.querySelector('[name=subject]')?.value.includes('Pro'));await fits();check('waitlist',await $('[name=subject]').inputValue()==='Join waitlist: Pro');
 if(!mobile){await $('[name=name]').fill('Site verification');await $('[name=email]').fill('qa@example.com');await $('[name=subject]').fill('Contact form verification');await $('[name=message]').fill('Automated deployment check only. Please discard without replying.');await $('form button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('[data-shipsite-status]').textContent.includes('Message saved'));check('contact',true)}
 await settle();await ctx.close();
}
try{await run(1440);await run(390);if(engine==='chromium')await run(375)}catch(e){console.error(e);process.exitCode=1}finally{await browser.close();if(report.consoleErrors.length||report.failedRequests.length||report.overflow.length)process.exitCode=1;console.log('VERIFY_LIVE '+JSON.stringify(report))}
