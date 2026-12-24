import {generate,type Notes} from '../../lib/procedure';
self.onmessage=({data}:MessageEvent<Notes>)=>{
 try{const draft=generate(data,(done,total)=>{if(done===total||done%Math.ceil(total/80)===0)self.postMessage({done,total})});self.postMessage({draft})}
 catch{self.postMessage({error:'structure'})}
};
