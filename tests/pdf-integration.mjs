// Optional repeatable PDF.js test on the user's source PDFs.
// Run from package root: node tests/pdf-integration.mjs "question.pdf" "solution.pdf"
// Browser builds of PDF.js require a DOMMatrix polyfill in Node. Install dev-only pdfjs-dist v5 if needed.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
await import(createRequire(import.meta.url).resolve('pdfjs-dist/legacy/build/pdf.mjs'));
const lib=await import('../vendor/pdf.min.js');
import {pageItems,convert,validate} from '../parser.mjs';
import {pdf,questionBlock,solutionBlock,canEncode} from '../pdf-export.mjs';
import {roundTrip} from '../qa-core.mjs';
lib.GlobalWorkerOptions.workerSrc=fileURLToPath(new URL('../vendor/pdf.worker.min.js',import.meta.url));
const font=fs.readFileSync(new URL('../assets/DejaVuSans.ttf',import.meta.url)),metrics=JSON.parse(fs.readFileSync(new URL('../assets/font-metrics.json',import.meta.url)));
async function read(filename){
 const d=await lib.getDocument({data:new Uint8Array(fs.readFileSync(filename)),useSystemFonts:true}).promise;let pages=[];
 try{for(let n=1;n<=d.numPages;n++){let p=await d.getPage(n),v=p.getViewport({scale:1}),t=await p.getTextContent();pages.push({number:n,width:v.width,height:v.height,items:pageItems(t.items,v.width,v.height)});p.cleanup();}return pages;}finally{await d.destroy();}
}
async function testRecords(records){const q=pdf(records.map(questionBlock),font,metrics),s=pdf(records.map(solutionBlock),font,metrics);let result=await roundTrip(lib,q,s,records);console.log(JSON.stringify({records:records.length,...result},null,2));assert.ok(result.passed);}
if(process.argv.length>=4){
 const q=await read(process.argv[2]),s=await read(process.argv[3]),r=convert(q,s,{subject:'Polity',expected:33});assert.equal(q.length,47);assert.equal(s.length,50);assert.equal(r.records.length,33);assert.equal(r.answersDetected,33);assert.equal(validate(r,x=>canEncode(x,metrics)).errors,0);await testRecords(r.records.slice(0,5));await testRecords(r.records);
}
const hundred=Array.from({length:100},(_,i)=>({originalNo:i+1,text:'Synthetic question '+(i+1)+' for load testing only.',opts:['Alpha','Beta','Gamma','Delta'],answer:'abcd'[i%4],explanation:'Synthetic source explanation '+(i+1)+'.',subject:'Test',topic:'Synthetic',year:'',subtopic:''}));await testRecords(hundred);
