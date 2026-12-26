// Read-only compatibility harness extracted verbatim from MistakeLab V63.1.
// Runs only on local generated document text; does not import application or cloud code.
let pending;const fields={testname:{value:"Compatibility test"},importpaper:{value:"GS"},importstatus:{textContent:""}};const $=id=>fields[id];const uid=()=>"check";const standardMarks=()=>2;const standardPenalty=()=>.66;const previewImport=()=>{};
function topicGuess(q){let m=q.explanation.match(/PRELIMS BYTES\s*About\s+([^:]{3,100}):/i);return m?m[1].trim():q.subject.split(' - ').pop()||'Unclassified'}
function pdfClean(s){return s.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,' ').replace(/\u00AD/g,'')}
function pdfLines(items){let rows=[];for(const it of items.filter(x=>typeof x.str==='string'&&pdfClean(x.str).trim()).sort((a,b)=>b.transform[5]-a.transform[5]||a.transform[4]-b.transform[4])){let y=it.transform[5],row=rows.length&&Math.abs(rows[rows.length-1].y-y)<2.5?rows[rows.length-1]:null;if(!row){row={y,items:[]};rows.push(row)}row.items.push(it)}return rows.map(r=>r.items.sort((a,b)=>a.transform[4]-b.transform[4]).map(it=>pdfClean(it.str)).join(' ')).join('\n')}
function parseForum(paper,sol,expected=100){const split=s=>[...s.matchAll(/(?:^|\n)\s*Q\s*\.\s*(\d{1,3})\s*\)\s*/gi)];let ph=split(paper),sh=split(sol),qm=new Map(),sm=new Map();for(let i=0;i<ph.length;i++){let h=ph[i],n=+h[1],b=paper.slice(h.index+h[0].length,ph[i+1]?.index??paper.length).trim(),os=[...b.matchAll(/(?:^|\n)\s*\(?([a-d])\s*\)\s*/gi)];let seq=[];for(let o of os){if(o[1].toLowerCase()==='a')seq=[o];else if(o[1].toLowerCase()==='abcd'[seq.length])seq.push(o);if(seq.length===4)break}if(seq.length===4)qm.set(n,{n,text:b.slice(0,seq[0].index).trim(),opts:seq.map((o,j)=>b.slice(o.index+o[0].length,seq[j+1]?.index??b.length).trim())})}for(let i=0;i<sh.length;i++){let h=sh[i],b=sol.slice(h.index+h[0].length,sh[i+1]?.index??sol.length),a=b.match(/\bAns\s*\)\s*([a-d])\b/i);if(!a)continue;let topic=b.match(/^\s*Topic\s*:\s*\)\s*([^\n]+)/im)?.[1]?.trim()||'Current Affairs',sub=b.match(/^\s*Subtopic\s*:\s*\)\s*([^\n]+)/im)?.[1]?.trim();let exp=b.replace(/^.*?Exp\s*\)\s*/is,'').split(/\n\s*Subject\s*:/i)[0].trim();sm.set(+h[1],{key:'abcd'.indexOf(a[1].toLowerCase()),subject:topic,explanation:exp,tag:'Current Affairs',level:'Unknown',sourceSubject:'Current Affairs',sourceTopic:topic,sourceSubtopic:sub||''})}let missing=[];let qs=[];for(let n=1;n<=expected;n++){if(!qm.has(n)||!sm.has(n)){missing.push(n);continue}let q={...qm.get(n),...sm.get(n)};q.topic=q.sourceSubtopic||"Unclassified — review";qs.push(q)}if(qm.size!==expected||sm.size!==expected||qs.some(q=>!q.text||q.opts.some(o=>!o)))throw Error("ForumIAS question count or option validation failed");if(missing.length)throw Error('ForumIAS: missing question or answer '+missing.join(', ')+' (questions '+qm.size+', answers '+sm.size+')');return qs}
function parseSolutions(raw,expected){let s=pdfClean(raw).replace(/Prelims\s+Navigator\s+Program\s*Test\s*[-–]\s*\d+\s*\([^)]*\)\s*\d*/gi,'').replace(/\bA\s*nswer\s*:/gi,'Answer:').replace(/\s+/g,' ');let heads=[...s.matchAll(/\bQ\s*(\d{1,3})\s*[.):]\s*/gi)];let out=new Map(),bad=[],keyMap=new Map();for(let i=0;i<heads.length;i++){let h=heads[i],n=+h[1],b=s.slice(h.index+h[0].length,heads[i+1]?.index??s.length).trim();if(/^[A-D]\b/i.test(b)&&b.length<20){keyMap.set(n,b[0].toUpperCase());continue}let m=b.match(/\bAnswer\s*:\s*(?:\(\s*([a-d])\s*\)|([a-d])\s*[.)]?\b)/i);if(!m)continue;let pre=b.slice(0,m.index),opts=[...pre.matchAll(/\(\s*([a-d])\s*\)/gi)];let seq=[];for(const o of opts){let letter=o[1].toLowerCase();if(letter==='a')seq=[o];else if(letter==='abcd'[seq.length])seq.push(o);if(seq.length===4)break}if(seq.length!==4){bad.push(n);continue}let options=seq.map((o,j)=>pre.slice(o.index+o[0].length,seq[j+1]?.index??pre.length).trim());let text=pre.slice(0,seq[0].index).trim();if(!text||options.some(x=>!x)){bad.push(n);continue}let tail=b.slice(m.index+m[0].length),meta=tail.match(/Subject\s*:\s*(.*?)\s*Tags?\s*:\s*(.*?)\s*Level\s*:\s*(\w+)/i);let q={n,text,opts:options,key:'ABCD'.indexOf((m[1]||m[2]).toUpperCase()),explanation:tail.slice(0,meta?.index??tail.length).trim(),subject:meta?.[1]||'Other',tag:meta?.[2]||'Unclassified',level:meta?.[3]||'Unknown'};q.topic=topicGuess(q);out.set(n,q)}let result=[...out.values()].sort((a,b)=>a.n-b.n),count=expected||Math.max(0,...out.keys(),...keyMap.keys()),missing=Array.from({length:count},(_,i)=>i+1).filter(n=>!out.has(n));if(!result.length||missing.length||result.length!==count)throw Error(`Extracted ${result.length} of ${count||'?'} questions. ${missing.length?'Missing: '+missing.map(n=>'Q'+n).join(', ')+'. ':''}${bad.length?'Could not read options: '+bad.join(', ')+'. ':''}Check OCR quality and ensure the solutions contain full questions and answer labels. No incomplete quiz was saved.`);for(const q of result){if(keyMap.has(q.n)&&keyMap.get(q.n)!=='ABCD'[q.key])throw Error('Answer key mismatch at Q'+q.n+'; verify solution PDF.')}return result}
function vrOptions(b){let os=[...b.matchAll(/^[ \t]*\(\s*([a-d])\s*\)\s*/gim)];let seq=[];for(const o of os){let l=o[1].toLowerCase();if(l==='a')seq=[o];else if(l==='abcd'[seq.length])seq.push(o);if(seq.length===4)break}if(seq.length!==4)return null;let text=b.slice(0,seq[0].index).trim();let opts=seq.map((o,i)=>b.slice(o.index+o[0].length,seq[i+1]?.index??b.length).replace(/\n[ \t]*\d{1,2}[ \t]*$/,'').trim());return text&&opts.every(Boolean)?{text,opts}:null}
function vrPage(items,w,h){let body=items.filter(i=>i.transform[5]>h*.035&&i.transform[5]<h*.955);let cols=[body.filter(i=>i.transform[4]<w/2),body.filter(i=>i.transform[4]>=w/2)];return cols.map((col,j)=>pdfLines(col.map(i=>{let x=i.transform[4],s=pdfClean(i.str);if(/^\s*\d{1,3}\s*\./.test(s)&&(j?x>=w*.5&&x<w*.525:x>w*.025&&x<w*.065))return {...i,str:'Q'+s.trimStart()};return i}))).join('\n')}
function vrParse(papers,sols,n){let paper=papers.find(s=>/V8813|PowerUp|VAJIRAM/i.test(s));let sol=sols.find(s=>/PowerUp|VAJIRAM|V8813/i.test(s));if(!paper||!sol)return null;let p=papers.find(x=>/^\s*Q\s*1\s*\./m.test(x)&&/^\s*Q\s*2\s*\./m.test(x));if(!p)return null;let h=[...p.matchAll(/^\s*Q\s*(\d{1,3})\s*\.\s*/gm)],qm=new Map();for(let i=0;i<h.length;i++){let k=+h[i][1];if(k<1||k>n)continue;let b=p.slice(h[i].index+h[i][0].length,h[i+1]?.index??p.length).replace(/^.*(?:PowerUp Prelims Test Series|GS Test\s*[-–]|VAJIRAM & RAVI).*$/gim,'');let q=vrOptions(b);if(q)qm.set(k,{n:k,...q})}let best=sols.map(s=>({s,...uSolutions(s,n)})).sort((a,b)=>b.out.size-a.out.size)[0];let first=best.s.search(/(?:^|\n)\s*Q\s*1\s*\./i);let key=new Map();for(const m of best.s.slice(0,first<0?0:first).matchAll(/\b(\d{1,3})\s*\.\s*\(\s*([a-d])\s*\)/gi))key.set(+m[1],'abcd'.indexOf(m[2].toLowerCase()));let qs=[];for(let i=1;i<=n;i++){let a=qm.get(i),b=best.out.get(i);let k=key.get(i);let answer=b?.key??k??-1;if(best.conflicts.has(i)||(b&&k!==undefined&&b.key!==k))answer=-1;qs.push({n:i,text:'',opts:['','','',''],explanation:'',tag:'Unclassified',level:'Unknown',...a,...b,key:answer,subject:'Unclassified',chapter:'Unclassified',topic:'Unclassified — review'})}return {qs,questions:qm.size,answers:best.out.size,table:key.size,conflicts:qs.filter(q=>q.key<0).length}}
function uClean(s){return String(s||'').normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'').replace(/\u00ad/g,'').replace(/\r/g,'').replace(/[^\S\n]+/g,' ').trim()}
function uHeads(s,plain=false){return [...s.matchAll(plain? /^\s*(?:Q(?:uestion)?\s*\.?\s*)?(\d{1,3})\s*[.):\-]\s*/gim:/^\s*Q(?:uestion)?\s*\.?\s*(\d{1,3})\s*[.):\-]\s*/gim)]}
function uOptions(b){let os=[...b.matchAll(/(?:^|\n)\s*(?:\(\s*([a-d])\s*\)|([a-d])\s*[).:]|\[\s*([a-d])\s*\])\s*/gi)]; if(os.length<4)os=[...b.matchAll(/(?:^|\s)\(\s*([a-d])\s*\)\s*/gi)];let seq=[];for(const o of os){let l=(o[1]||o[2]||o[3]).toLowerCase();if(l==='a')seq=[o];else if(l==='abcd'[seq.length])seq.push(o);if(seq.length===4)break}if(seq.length!==4)return null;let text=b.slice(0,seq[0].index).trim(),opts=seq.map((o,i)=>b.slice(o.index+o[0].length,seq[i+1]?.index??b.length).trim());return text&&opts.every(Boolean)?{text,opts}:null}
function uQuestions(raw,count){let s=uClean(raw),out=new Map();for(const plain of [false,true]){let h=uHeads(s,plain);for(let i=0;i<h.length;i++){let n=+h[i][1];if(n<1||n>count||out.has(n))continue;for(let j=i+1;j<=h.length;j++){if(j>i+1&&+h[j-1][1]===n+1)break;let b=s.slice(h[i].index+h[i][0].length,h[j]?.index??s.length).split(/\n\s*(?:Answer|Ans|Correct answer)\s*[:).]/i)[0];let q=uOptions(b);if(q){out.set(n,{n,...q});break}if(j-i>15)break}}}return out}
function uSolutions(raw,count){let s=uClean(raw),out=new Map(),conflicts=new Set();function put(n,key,extra={}){if(n<1||n>count)return;if(out.has(n)&&out.get(n).key!==key)conflicts.add(n);out.set(n,{...out.get(n),...extra,key})}let h=uHeads(s);if(!h.length)h=uHeads(s,true);for(let i=0;i<h.length;i++){let n=+h[i][1],b=s.slice(h[i].index+h[i][0].length,h[i+1]?.index??s.length),a=b.match(/(?:^|\n)\s*(?:A\s*nswer|Ans\.?|Correct\s+answer|Solution)\s*[:.)\-]\s*\(?\s*([a-d])\b/i);if(!a)continue;let meta=k=>b.match(new RegExp('^\\s*'+k+'[ \\t]*[:)][ \\t]*\\)?[ \\t]*([^\\n]+)','im'))?.[1]?.trim()||'';let sub=meta('Subtopic'),topic=meta('Topic'),subject=meta('Subject');let exp=b.slice(a.index+a[0].length).replace(/^.*?\n\s*(?:Exp\.?|Explanation)\s*[:)]\s*/is,'').split(/\n\s*Subject\s*[:)]/i)[0].trim();put(n,'abcd'.indexOf(a[1].toLowerCase()),{explanation:exp,subject,chapter:topic,topic:sub,tag:meta('Tags?'),level:meta('Level|Difficulty')})}for(const m of s.matchAll(/\bQ\s*\.?\s*(\d{1,3})\s*[.):\-]?\s+\(?([A-D])\)?(?=\s*(?:Q\s*\.?\s*\d|\n|$))/gi))put(+m[1],'ABCD'.indexOf(m[2].toUpperCase()));return {out,conflicts}}
function uDraft(papers,sols,n,files){let vr=vrParse(papers,sols,n);if(vr&&vr.questions>0){pending={id:uid(),name:$('testname').value.trim()||files[0]?.name.replace(/\.pdf$/i,'')||'Vajiram & Ravi test',duration:Math.ceil(n*1.2),marks:standardMarks($('importpaper').value),penalty:standardPenalty($('importpaper').value),qs:vr.qs,files};$('importstatus').textContent=`Vajiram & Ravi: ${vr.questions}/${n} questions, ${vr.answers} detailed keys, ${vr.table} table keys, ${vr.conflicts} missing/conflicting answers. Review table formatting and classify topics before saving.`;previewImport();return;}let candidates=[];papers=[...new Set(papers)];sols=[...new Set(sols)];for(const s of sols){try{let qs=parseSolutions(s,n);candidates.push(new Map(qs.map(q=>[q.n,q])))}catch(e){}for(const p of papers){try{let qs=parseForum(p,s,n);candidates.push(new Map(qs.map(q=>[q.n,q])))}catch(e){}}}let pm=papers.map(p=>uQuestions(p,n)).sort((a,b)=>b.size-a.size)[0]||new Map(),sm=sols.map(s=>uSolutions(s,n)).sort((a,b)=>b.out.size-a.out.size)[0]||{out:new Map(),conflicts:new Set()},best=candidates.sort((a,b)=>b.size-a.size)[0]||new Map();let qs=[];for(let i=1;i<=n;i++){let a=best.get(i),p=pm.get(i),s=sm.out.get(i);let q={n:i,text:'',opts:['','','',''],key:-1,subject:'Unclassified',chapter:'Unclassified',topic:'Unclassified — review',tag:'Unclassified',level:'Unknown',explanation:'',...(p||{}),...(s||{}),...(a||{})};if(!q.subject)q.subject='Unclassified';if(!q.topic)q.topic='Unclassified — review';if(!q.chapter)q.chapter='Unclassified';if(sm.conflicts.has(i)||(a&&s&&a.key!==s.key))q.key=-1;qs.push(q)}let complete=qs.filter(q=>q.text&&q.opts.every(Boolean)&&q.key>=0).length;pending={id:uid(),name:$('testname').value.trim()||files[0]?.name.replace(/\.pdf$/i,'')||'Imported test',duration:Math.ceil(n*1.2),marks:standardMarks($('importpaper').value),penalty:standardPenalty($('importpaper').value),qs,files};$('importstatus').textContent=`${complete}/${n} structurally complete. Review every question and answer against the original PDF; missing or conflicting fields must be corrected.`;previewImport()}
function v16Keys(text,n){const keys=new Map(),conflicts=new Set();for(const m of text.matchAll(/(?:^|\s)(?:Q\s*\.?\s*)?(\d{1,3})\s*[.):\-]?\s*(?:\(\s*([a-d])\s*\)|([a-d])(?=\s|$))/gi)){let i=+m[1],k='abcd'.indexOf((m[2]||m[3]).toLowerCase());if(i<1||i>n)continue;if(keys.has(i)&&keys.get(i)!==k)conflicts.add(i);keys.set(i,k)}for(const i of conflicts)keys.delete(i);return {keys,conflicts}}
/* Infer question counts from numbered questions and answer keys when a cover omits the count. */
const QuestionCount51=(()=>{
'use strict';
function prefix(map){
 let n=0;
 while(n<300&&map.has(n+1))n++;
 return n;
}
function determine(papers,solutions,manual,keyText=''){
 const entry=String(manual??'').trim();
 if(entry!==''){
  const n=Number(entry);if(!Number.isInteger(n)||n<1||n>300)throw Error('Expected question count must be between 1 and 300.');
  return {count:n,source:'entered manually'};
 }
 const ps=(papers||[]).filter(s=>typeof s==='string'),ss=(solutions||[]).filter(s=>typeof s==='string');
 const covers=ps.map(uClean);
 const declared=[];
 for(const s of covers){
  for(const m of s.matchAll(/\b(?:contains?|total(?:\s+number\s+of)?|number\s+of)\s*[:\-]?\s*(\d{1,3})\s*(?:items|questions)\b/gi)){
   const n=Number(m[1]);if(n>=1&&n<=300)declared.push(n);
  }
 }
 const unique=[...new Set(declared)];
 if(unique.length>1)throw Error('The paper states conflicting question counts. Enter the expected count.');
 if(unique.length===1)return {count:unique[0],source:'stated in question paper'};
 const qmaps=[...ps,...ss].map(s=>uQuestions(s,300)),amaps=ss.map(s=>uSolutions(s,300).out);
 if(keyText)amaps.push(v16Keys(keyText,300).keys);
 const q=Math.max(0,...qmaps.map(prefix)),a=Math.max(0,...amaps.map(prefix));
 const explicitHigh=Math.max(0,...[...ps,...ss].flatMap(s=>[...uClean(s).matchAll(/^\s*Q(?:uestion)?\s*\.?\s*(\d{1,3})\s*[.):\-]/gim)].map(m=>Number(m[1])).filter(n=>n<=300)));
 if(explicitHigh>Math.max(q,a)&&Math.max(q,a)>=3)throw Error('Detected question numbering beyond the inferred count. Enter the expected count after checking the source.');

 if(q>=3&&a>=3&&q!==a){
  // Permit a small number of missing parsed questions if the answer key covers them.
  const best=qmaps.reduce((best,m)=>Math.max(best,Array.from({length:a},(_,i)=>m.has(i+1)).filter(Boolean).length),0);
  if(a>q&&best>=Math.ceil(a*.8))return {count:a,source:'answer key, corroborated by parsed questions'};
  throw Error('Question numbers and answer keys suggest different counts ('+q+' and '+a+'). Enter the expected count.');
 }
 if(q>=3&&a>=3)return {count:q,source:'numbered questions and answer key'};
 if(q>=3)return {count:q,source:'consecutive numbered questions'};
 if(a>=3)return {count:a,source:'consecutive answer keys'};
 throw Error('Could not infer a reliable question count. Enter the expected count and retry.');
}
return {determine};
})();

/* Recover a missing first question after a repeated exam-booklet cover notice. */
(() => {
'use strict';
const old=uQuestions;
uQuestions=function(raw,count){
 const out=old(raw,count);if(out.has(1))return out;
 const s=uClean(raw),cover=/DO\s+NOT\s+OPEN\s+THIS\s+TEST\s+BOOKLET\s+UNTIL\s+YOU\s+ARE\s+TOLD\s+TO\s+DO\s+SO/gi;
 const notices=[...s.matchAll(cover)];if(notices.length<2)return out;
 const start=notices.at(-1).index+notices.at(-1)[0].length,after=s.slice(start);
 const head=after.match(/^\s*(?:Q(?:uestion)?\s*\.?\s*)?1\s*[.):\-]\s*/im);
 if(!head)return out;
 const body=after.slice(head.index+head[0].length),d=body.match(/(?:^|\n)\s*(?:\(\s*d\s*\)|d\s*[).:]|\[\s*d\s*\])\s*/i);
 if(!d||d.index>20000)return out;
 const tail=body.slice(d.index+d[0].length),next=tail.match(/^\s*(?:Q(?:uestion)?\s*\.?\s*)?2\s*[.):\-]\s*/im);
 if(!next||next.index>10000)return out;
 const piece=body.slice(0,d.index+d[0].length+next.index),q=uOptions(piece);
 if(q&&q.text.length>=40&&q.opts.every(x=>x.length>0))out.set(1,{n:1,...q});
 return out;
};
})();

export {pdfLines, vrPage, uQuestions, uSolutions, QuestionCount51};
export function draftCheck(papers,solutions,n){const info=QuestionCount51.determine(papers,solutions,n);uDraft(papers,solutions,info.count,[]);return {count:info.count,qs:pending.qs,message:fields.importstatus.textContent};}