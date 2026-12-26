import assert from 'node:assert/strict';
import test from 'node:test';
import {convert,validate,similarity} from '../parser.mjs';
import {pdf,canEncode,questionBlock,solutionBlock,zip} from '../pdf-export.mjs';
import fs from 'node:fs';
const lines=(arr,number=1)=>({number,width:595,height:842,items:arr.map((text,k)=>({text,x:45,y:55+k*13,w:350,h:12,k}))});
const letters='abcd';
const q=(n)=>['Q'+n+'. Which unique concept belongs to item '+n+'?','(a) Alpha '+n,'(b) Beta '+n,'(c) Gamma '+n,'(d) Delta '+n];
const s=(n)=>['Q'+n+'.','Answer: ('+letters[(n-1)%4]+')','Explanation: Source explanation '+n+'.'];
const doc=(arr)=>arr.map((x,i)=>lines(x,i+1));
const full=(n)=>[...q(n),...s(n).slice(1)];
test('100 questions, all four options, reverse-order solution numbers',()=>{
 const qs=doc(Array.from({length:100},(_,i)=>q(i+1)));
 const ss=doc(Array.from({length:100},(_,i)=>full(100-i)));
 const r=convert(qs,ss,{expected:100});assert.equal(r.records.length,100);assert.equal(r.answersDetected,100);assert.equal(r.records.filter(x=>x.opts.every(Boolean)).length,100);
 assert.ok(r.records.every((x,i)=>x.answer===letters[i%4]&&x.explanation==='Source explanation '+(i+1)+'.'));
 assert.equal(validate(r).errors,0);assert.equal(validate(r).ready,false);
});
test('combined PDF and horizontal options',()=>{
 let r=convert([lines(['Q1. Select the source item.','(a) Alpha   (b) Beta   (c) Gamma   (d) Delta','Answer: (b)','Explanation: Given source.'])],[],{combined:true,expected:1});
 assert.equal(r.records[0].answer,'b');assert.deepEqual(r.records[0].opts,['Alpha','Beta','Gamma','Delta']);
});
test('key-only answers require manual review',()=>{
 let r=convert(doc([q(1),q(2)]),[lines(['1. B  2. D'])],{expected:2});
 assert.deepEqual(r.records.map(x=>x.answer),['b','d']);assert.equal(validate(r).warnings,2);assert.equal(validate(r).ready,false);
});
test('missing answer never filled',()=>{let r=convert(doc([q(1),q(2)]),doc([full(1)]),{expected:2});assert.equal(r.records[1].answer,'');assert.equal(validate(r).missingAnswers,1)});
test('duplicate and missing option block final export',()=>{let r=convert(doc([q(1),q(1),q(2).slice(0,4)]),doc([full(1),full(2)]),{expected:3});assert.ok(validate(r).duplicates>=2);assert.ok(validate(r).missingOpts>=1);assert.equal(validate(r).ready,false)});
test('conflicting answer labels stay unresolved',()=>{let r=convert(doc([q(1)]),doc([[...full(1),'Answer: (d)']]),{expected:1});assert.equal(r.records[0].answer,'');assert.equal(validate(r).missingAnswers,1)});
test('mismatching option order never silently transfers answer',()=>{let v=full(1);[v[1],v[2]]=['(a) Beta 1','(b) Alpha 1'];let r=convert(doc([q(1)]),doc([v]),{expected:1});assert.equal(r.records[0].answer,'');assert.ok(r.records[0].flags.some(x=>x.includes('Options differ')))});
test('explicit expected count gate',()=>{let r=convert(doc([q(1)]),doc([full(1)]),{expected:2});r.sourceAccepted=true;assert.equal(validate(r).countOK,false);assert.equal(validate(r).ready,false)});
test('PDF font, searchable structure and unsupported script safeguards',()=>{let root=new URL('../assets/',import.meta.url),font=fs.readFileSync(new URL('DejaVuSans.ttf',root)),m=JSON.parse(fs.readFileSync(new URL('font-metrics.json',root)));assert.ok(canEncode('₹ 2026 – “correct”',m));assert.equal(canEncode('हिन्दी',m),false);let r=convert(doc([q(1)]),doc([full(1)]),{expected:1});let p=pdf(r.records.map(questionBlock),font,m);assert.ok(Buffer.from(p).toString().startsWith('%PDF-1.7'));assert.ok(Buffer.from(p).toString().includes('/ToUnicode'));assert.ok(pdf(r.records.map(solutionBlock),font,m).length>10000);assert.ok(Buffer.from(zip({'test.pdf':p})).readUInt32LE(0)===0x04034b50)});
test('two-column question ordering by page coordinates',()=>{
 const p=lines([]);p.items=[...q(1).map((text,k)=>({text,x:40,y:55+k*15,w:220,h:12,k})),...q(2).map((text,k)=>({text,x:330,y:55+k*15,w:220,h:12,k:k+5}))];
 let r=convert([p],doc([full(2),full(1)]),{layout:'auto',expected:2});
 assert.deepEqual(r.records.map(x=>x.originalNo),[1,2]);assert.deepEqual(r.records.map(x=>x.answer),['a','b']);
});
test('multiline question spanning pages',()=>{
 const p1=lines(['Q1. Review these statements:','I. First statement.'],1),p2=lines(['II. Second statement.','Which is correct?','(a) First','(b) Second','(c) Both','(d) Neither'],2);
 let r=convert([p1,p2],doc([['Q1.','Answer: (c)','Explanation: Both are stated in the source.']]),{expected:1});assert.ok(r.records[0].text.includes('II. Second statement.'));assert.equal(r.records[0].answer,'c');assert.equal(r.records[0].sourcePage,1);
});
