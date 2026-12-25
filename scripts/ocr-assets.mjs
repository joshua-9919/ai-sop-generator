// Ship the lockfile-pinned English model and CPU-only runtime on our origin.
import {mkdirSync,copyFileSync} from 'node:fs';
const dir='dist/ocr/';
mkdirSync(dir,{recursive:true});
for(const path of ['tesseract.js/dist/worker.min.js','tesseract.js-core/tesseract-core-lstm.wasm.js','@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz']) copyFileSync('node_modules/'+path,dir+path.split('/').pop());
