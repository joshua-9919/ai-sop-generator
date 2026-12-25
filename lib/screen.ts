export type View={time:number;image:string;text:string;source:string;alternates?:View[]};
export function stamp(t:number){return `${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(2).padStart(5,'0')}`}
export const bytes=100*1024*1024, seconds=120;
export function subtitles(raw:string){
 const toSeconds=(s:string)=>s.replace(',','.').split(':').reduce((a,b)=>60*a+Number(b),0);
 return raw.replace(/\r/g,'').split(/\n\s*\n/).flatMap(block=>{
 const m=block.match(/^(\d+(?::\d+){1,2}[.,]\d+)\s+-->\s+(\d+(?::\d+){1,2}[.,]\d+).*\n([\s\S]+)/m);
 if(!m)return [];
 const start=toSeconds(m[1]),end=toSeconds(m[2]),text=m[3].replace(/<[^>]*>/g,'').trim();
 return end>start&&text?[{start,end,text}]:[];
 }).sort((a,b)=>a.start-b.start)
}
function different(a:Uint8ClampedArray,b:Uint8ClampedArray){
 let n=0;
 for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>65)n++}
 return n>a.length/4*.004;
}
// Compare with the first retained frame, not a chain of small changes.
function similar(a:Uint8ClampedArray,b:Uint8ClampedArray,sameText:boolean,sameDisplay:boolean){
 let changed=0,strong=0,total=0;
 for(let i=0;i<a.length;i+=4){
  const delta=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
  total+=delta;
  if(delta>65)changed++;
  if(delta>180)strong++;
 }
 const size=a.length/4;
 if(sameDisplay)return changed/size<.10&&strong/size<.07&&total/size<22;
 return changed<size*(sameText ? .04 : .02)&&strong<size*(sameText ? .004 : .001)&&total<size*(sameText ? 12 : 8);
}
function groupScreens(views:View[],prints:Uint8ClampedArray[],texts:string[]){
 const result:View[]=[];
 const normalize=(value:string)=>value.toLowerCase().replace(/\s+/g,'');
 const recognized=(v:View)=>v.source==='Screen text · verify'||v.source==='Screen text';
 let first=-1;
 views.forEach((view,i)=>{
  const text=texts[i]||'';
  const previous=views[first];
  const sameDisplay=first>=0&&recognized(previous)&&recognized(view)&&
   Math.abs(view.time-previous.time)<=2&&normalize(view.text)===normalize(previous.text);
  if(first>=0&&(sameDisplay||text===(texts[first]||''))&&similar(prints[first],prints[i],!!text,sameDisplay)){
   // Keep the actual timestamp and screenshot available for later caption matching.
   (result[result.length-1].alternates??=[]).push(view);
  }else{first=i;result.push({...view})}
 });
 return result;
}
export async function scan(blob:Blob,signal:AbortSignal,show:(views:View[],status:string,progress:number)=>void){
 if(!blob.size||blob.size>bytes)throw Error('Choose a nonempty video up to 100 MB.');
 const video=document.createElement('video'),url=URL.createObjectURL(blob);
 video.muted=true;video.playsInline=true;video.preload='auto';
 function wait(event:string){return new Promise<void>((resolve,reject)=>{
 const timer=setTimeout(fail,15000);
 function done(){clearTimeout(timer);video.removeEventListener(event,done);video.removeEventListener('error',fail);signal.removeEventListener('abort',fail);resolve()}
 function fail(){reject(Error('Could not decode this clip. Try a WebM or MP4 that plays in this browser.'));done()}
 signal.addEventListener('abort',fail);video.addEventListener(event,done);video.addEventListener('error',fail);
 })}
 const views:View[]=[],prints:Uint8ClampedArray[]=[];
 try{
 const ready=wait('loadeddata');video.src=url;await ready;
 if(!Number.isFinite(video.duration)){
 // MediaRecorder WebM often has no duration element. Seek past EOF to index the stream.
 const end=wait('seeked');video.currentTime=1e7;await end;
 }
 const length=video.duration;
 if(!(length>0&&length<=seconds))throw Error('Use a video with a readable duration of up to 2 minutes.');
 const small=document.createElement('canvas'),full=document.createElement('canvas');small.width=192;small.height=108;
 const scale=Math.min(1,1280/video.videoWidth,1080/video.videoHeight);
 full.width=Math.max(1,video.videoWidth*scale);full.height=Math.max(1,video.videoHeight*scale);
 const ctx=small.getContext('2d',{willReadFrequently:true})!,large=full.getContext('2d')!;
 const count=Math.min(320,Math.max(16,Math.ceil(length*6)));
 for(let i=0;i<=count&&views.length<24;i++){
 signal.throwIfAborted();const time=i*length/count;
 if(video.currentTime!==time){const sought=wait('seeked');video.currentTime=time;await sought}
 ctx.drawImage(video,0,0,192,108);const pixels=ctx.getImageData(0,0,192,108).data;
 if(prints.every(p=>different(p,pixels))){
 prints.push(pixels);large.drawImage(video,0,0,full.width,full.height);
 views.push({time,image:full.toDataURL('image/jpeg',.88),source:'Needs confirmation',text:`Check the screen at ${stamp(time)} and confirm the action and expected result.`});
 }
 if(i%5===0)show([...views],`Finding screens · ${stamp(time)} of ${stamp(length)}`,i/count*.5);
 }
 }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
 signal.throwIfAborted();show([...views],'Screens found · loading local English reader',.5);
 const texts:string[]=[];
 let reader:import('tesseract.js').Worker|undefined;
 const stop=()=>{void reader?.terminate()};signal.addEventListener('abort',stop);
 try{
 const {createWorker,PSM}=await import('tesseract.js');signal.throwIfAborted();
 reader=await createWorker('eng',1,{workerBlobURL:false,workerPath:'/ocr/worker.min.js',corePath:location.origin+'/ocr/tesseract-core-lstm.wasm.js',langPath:location.origin+'/ocr',cacheMethod:'none',errorHandler:()=>{}});
 signal.throwIfAborted();await reader.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
 for(let i=0;i<views.length;i++){
 signal.throwIfAborted();show([...views],`Reading screen ${i+1} of ${views.length} locally`,.5+i/views.length*.5);
 const {data}=await reader.recognize(views[i].image);
 texts[i]=data.text.trim().replace(/\s+/g,' ');
 const labels=data.text.split('\n').map(s=>s.trim()).filter(s=>/[a-z]{3}/i.test(s)&&s.length<=85).slice(0,3);
 if(labels.length&&data.confidence>=40)views[i]={...views[i],source:'Screen text · verify',text:`Verify that “${labels.join('” and “')}” ${labels.length===1?'is':'are'} visible. Confirm the action before proceeding.`};
 }
 }catch{signal.throwIfAborted();return {views:groupScreens(views,prints,texts),notice:'English recognition unavailable. Check the screenshots or import captions.'}}
 finally{signal.removeEventListener('abort',stop);stop()}
 return {views:groupScreens(views,prints,texts),notice:'Review each draft against the recording. Screen changes do not prove clicks.'}
}
