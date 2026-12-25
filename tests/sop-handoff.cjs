// npm install --no-save playwright yaml && npx playwright install chromium
// NEXT_PUBLIC_BUILD_ENV=production NEXT_PUBLIC_SITE_URL=https://aisopgenerators.com npm run build
// npx wrangler d1 migrations apply DB --local --env preview
// npx wrangler dev --local --env preview --port 23789
// In another terminal: node tests/sop-handoff.cjs (uses the clipboard)
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {chromium} = require('playwright');
const YAML = require('yaml');
const base = 'http://localhost:23789', prod = 'https://aisopgenerators.com', skill = '/sop-to-skill/';
const marker = 'CargoProof778';
async function run(browser,width){
 const errors=[], requests=[], remaining=[];
 async function open(){
  const page=await browser.newPage({viewport:{width,height:width===375?812:900},permissions:['clipboard-read','clipboard-write']});
  page.setDefaultTimeout(20000);
  page.on('response',async r=>{
   if(r.url()===base+'/api/generate' && r.request().postDataJSON().consume)remaining.push((await r.json()).left);
  });
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().includes(marker))errors.push('console leak')});
  await page.context().route('**/*',route=>{
   const r=route.request(), url=new URL(r.url());

   const data=r.postData()||'';
   requests.push([url.pathname,data]);
   if([decodeURI(r.url()),JSON.stringify(r.headers()),data].some(s=>s.includes(marker)))errors.push('request leak');
   if(url.origin!==base)return route.abort();
   return route.continue();
  });
  return page;
 }
 let p=await open();
 const goto=async path=>{assert.equal((await p.goto(base+path)).status(),200);assert.equal(p.url(),base+path)};
 const fit=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,p.url());
 const urls=[...(await (await fetch(base+'/sitemap.xml')).text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 assert.equal(new Set(urls).size,15);assert(urls.includes(prod+skill));
 const metadata=[new Set(),new Set(),new Set(),new Set()];
 for(const url of urls){
  assert.equal(new URL(url).origin,prod);
  await goto(new URL(url).pathname);await fit();
  assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),url);
  assert.equal(await p.locator('h1').count(),1);
  assert(await p.locator('footer a[href="mailto:hello@aisopgenerators.com"]').count());
  const fields=[await p.title()];
  for(const sel of ['name=description','property="og:title"','property="og:description"'])fields.push(await p.locator(`meta[${sel}]`).getAttribute('content'));
  fields.forEach((s,i)=>{assert(s);metadata[i].add(s)});
  if(url===prod+'/')assert(await p.locator('a[href$="/sop-to-skill/"]').count());
 }
 for(const set of metadata)assert.equal(set.size,15);
 console.log(width,'15 routes: 200, canonical, H1, unique metadata, mail, fit');
 const button=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 const source=()=>p.locator('textarea:not([readonly])').first();
 async function download(name='Download SKILL.md'){
  const [file]=await Promise.all([p.waitForEvent('download'),button(name).click()]);
  const bytes=await readFile(await file.path());
  console.log(width,file.suggestedFilename(),bytes.length);
  if(name==='Download Word'){assert.equal(bytes.toString('ascii',0,2),'PK');return}
  const text=new TextDecoder('utf8',{fatal:true}).decode(bytes);
  if(name==='Download Markdown'){assert(text.includes(marker));return}
  assert.equal(file.suggestedFilename(),'SKILL.md');
  const [,yaml,body]=text.match(/^---\n([\s\S]+?)\n---\n([\s\S]+)$/);
  const meta=YAML.parse(yaml);
  assert.match(meta.name,/^[a-z0-9]+(-[a-z0-9]+)*$/);assert(meta.name.length<=64);
  assert.match(meta.description,/^[ -~]+$/);assert(/[a-z]/i.test(meta.description));
  assert(body.startsWith('\n# '));
  return {text,name:meta.name};
 }
 async function copy(){
  await button('Copy prompt').click();
  await p.getByText('Copied to clipboard.',{exact:true}).first().waitFor();
  const prompt=await p.evaluate(()=>navigator.clipboard.readText());
  for(const phrase of ['## Task','## Inputs','## Steps','## Stop and exceptions','## Verification','## Output evidence','Ask the user for missing','Never guess','read-only mode','human confirmation before any external write','sensitive action'])assert(prompt.includes(phrase),phrase);
  return prompt;
 }
 await goto(skill);
 assert.equal(await p.locator('h1').innerText(),'SOP to AI Skill & Prompt Converter');
 assert(!await p.locator('meta[name=robots][content*=noindex]').count());
 const start=requests.length;
 await button(/example|sample/i).first().click();
 const sample=await source().inputValue();assert(sample.length>100);
 await source().fill(sample+'\n'+marker);
 assert((await download()).text.includes(sample+'\n'+marker));
 await button(/clear/i).first().click();assert.equal(await source().inputValue(),'');
 await source().fill('  \n ');
 for(const name of ['Download SKILL.md','Copy prompt'])assert(!await button(name).isVisible()||await button(name).isDisabled());
 const input='# 货物核对\n\n1. 检查标签\n2. 记录重量\n\n'+marker+' <b id="probe">test</b>\n```';
 await p.evaluate(s=>navigator.clipboard.writeText(s),input);
 await source().focus();await p.keyboard.press('ControlOrMeta+a');await p.keyboard.press('ControlOrMeta+v');
 assert.equal(await source().inputValue(),input);
 const file=await download(),prompt=await copy();
 assert.deepEqual(await p.locator('.answer pre').allTextContents(),[file.text,prompt]);
 for(const pre of await p.locator('.answer pre').all())assert(await pre.isVisible());
 assert.equal(await p.locator('.answer small strong').innerText(),file.name);
 assert.equal(file.name,'sop-handoff');assert(file.text.endsWith(prompt));assert(prompt.includes(input));
 assert.equal(await p.locator('#probe').count(),0);await fit();
 await p.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject(new DOMException('Denied','NotAllowedError'))});
 await button('Copy prompt').click();
 await p.getByText(/Clipboard unavailable/).first().waitFor();
 assert(!await p.getByText('Copied to clipboard.',{exact:true}).first().isVisible());
 assert.equal(await p.locator('textarea[readonly]').last().inputValue(),prompt);
 assert.equal((await download()).text,file.text);
 assert(!requests.slice(start).some(([path])=>path.includes('/generate')));
 console.log(width,file.name,'prompt chars',prompt.length,'denied fallback equal');
 await p.context().close();
 p=await open();
 for(const path of ['/','/free-sop-generator/','/automatic-sop-generator/','/templates/employee-onboarding-sop/']){
  if(path.startsWith('/templates')){await p.context().close();p=await open()}
  await goto(path);
  const notes=p.locator('#process-notes');
  if(path.startsWith('/templates')){
   await p.getByText('Customize with AI',{exact:true}).first().click();
   await p.waitForFunction(()=>document.querySelector('#process-notes')?.value.length>20);
   assert.match(await notes.inputValue(),/start date/i);
  }
  await notes.fill(await notes.inputValue()+'\nCheck the label for '+marker+'.\nRecord parcel weight.\nConfirm shipment.');
  await p.locator('[data-tool-action=draft]').click();
  const fields=[marker+' Shipping review','Lead\nDeputy','Read label\nCheck address','Record mass','Bad label','Pause packing','Clerk','Verify receipt\nAttach reference'];
  const selectors=['Title','Roles & Responsibilities','Step 1','Step 2','Trigger 1','Action 1','Owner 1','Check 1'];
  for(const [i,label] of selectors.entries())await p.getByRole('textbox',{name:label,exact:true}).fill(fields[i]);
  await button('Move down').first().click();
  [fields[2],fields[3]]=[fields[3],fields[2]];
  await fit();
  const generated=await download(),copied=await copy();
  assert(generated.text.endsWith(copied));
  let pos=-1;
  for(const field of fields){const next=copied.indexOf(field,pos+1);assert(next>pos,field);pos=next}
  await download('Download Word');await download('Download Markdown');
  for(const name of ['Copy Markdown','Copy for Notion']){
   await p.evaluate(()=>navigator.clipboard.writeText(''));
   await button(name).click();
   assert((await p.evaluate(()=>navigator.clipboard.readText())).includes(marker));
  }
  await p.evaluate(()=>window.print=()=>window.didPrint=true);
  await button('Print / PDF').click();await p.waitForFunction(()=>window.didPrint);
  assert((await p.locator('.print-only').textContent()).includes(marker));
  await button(/skill|converter/i).filter({hasNotText:'Download'}).click();
  await p.waitForURL(base+skill);
  await p.locator('.answer pre').first().waitFor();
  assert.deepEqual(await p.locator('.answer pre').allTextContents(),[generated.text,copied]);
  assert(!await p.evaluate(m=>JSON.stringify([localStorage,sessionStorage]).includes(m),marker));
  await p.reload({waitUntil:'networkidle'});assert.equal(await source().inputValue(),'');
  console.log(width,path,'ordered edits, exports and one-use transfer OK');
 }
 assert.deepEqual(remaining,[2,1,0,2]);
 assert.equal(requests.filter(([path,data])=>path==='/api/generate' && JSON.parse(data).consume).length,4);
 console.log(width,'remaining (shared then fresh template context)',remaining,'requests checked',requests.length);
 assert.deepEqual(errors,[]);
 await p.context().close();
}
(async()=>{const browser=await chromium.launch();try{for(const width of [1440,375])await run(browser,width)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
