// Local positional extraction. No network or database access.
const LETTERS='abcd';
export const clean=s=>String(s??'').replace(/[\u200b-\u200f\ufeff\u00ad]/g,'').replace(/\u00a0/g,' ').replace(/\r/g,'').trim();
const flat=s=>clean(s).replace(/\s+/g,' ');
const norm=s=>flat(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
const tokens=s=>flat(s).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
export function similarity(a,b){const x=new Set(tokens(a)),y=new Set(tokens(b));return x.size&&y.size?2*[...x].filter(t=>y.has(t)).length/(x.size+y.size):0;}
export function pageItems(items,width,height){return items.filter(i=>typeof i.str==='string'&&clean(i.str)).map((i,k)=>({text:clean(i.str),x:i.transform[4],y:height-i.transform[5],w:i.width||0,h:Math.abs(i.height||i.transform[3]||12),k}));}
function lines(items){let rows=[];for(const it of [...items].sort((a,b)=>a.y-b.y||a.x-b.x)){let last=rows.at(-1);if(!last||Math.abs(last.y-it.y)>3){last={y:it.y,items:[]};rows.push(last)}last.items.push(it)}return rows.map(r=>({...r,text:r.items.sort((a,b)=>a.x-b.x).map(x=>x.text).join(' ')}))}
function joinLines(items){return lines(items).map(r=>r.text).join('\n')}
function sourceOrder(items){return [...items].sort((a,b)=>a.k-b.k).map(x=>x.text).join(' ')}
function questionText(items){return joinLines(items).split('\n').map(s=>s.trim()).filter(Boolean).join('\n')}
function deckHeader(page){let h=page.items.filter(i=>i.y<page.height*.14);let n=h.find(i=>/^Q\s*\d+$/i.test(i.text));let y=h.find(i=>/UPSC\s+CSE\s*\(Prelims\)\s*\d{4}/i.test(i.text));if(!n||!y)return null;let t=h.find(i=>/^Q\d+.*?:/i.test(i.text));return {originalNo:+n.text.replace(/\D/g,''),year:y.text.match(/\d{4}/)[0],topic:t?.text.split(':').slice(1).join(':').trim()||''}}
function tableStem(items){
 const rows=lines(items);
 // Detect a tabular header with three or more separately positioned labels.
 const header=rows.find(r=>r.items.some(i=>/^(organi[sz]ation|some of its functions|controlling union ministry)$/i.test(i.text))&&r.items.length>=3);
 if(!header)return {text:questionText(items),table:false};
 let heads=header.items.filter(i=>!/^Sl\.?$/i.test(i.text)&&!/^No\.?$/i.test(i.text));
 if(heads.length!==3)return {text:questionText(items),table:false,uncertain:true};
 const ids=rows.filter(r=>r.y>header.y&&r.items.some(i=>i.x<heads[0].x-8&&/^(?:\d+|[IVX]+)\.$/.test(i.text)));
 const last=rows.find(r=>r.y>(ids.at(-1)?.y??header.y)&&/^(?:In how many|How many|Which of|Select)/i.test(r.text));
 if(!ids.length||!last)return {text:questionText(items),table:false,uncertain:true};
 const before=rows.filter(r=>r.y<header.y).map(r=>r.text).join('\n');
 const headerEnd=ids[0].y;
 const labels=heads.map((h,i)=>flat(joinLines(items.filter(x=>x.y>=header.y-3&&x.y<headerEnd-3&&x.x>=h.x-5&&x.x<(heads[i+1]?.x??Infinity)-5))));
 let serial=rows.filter(r=>r.y>=header.y&&r.y<headerEnd).flatMap(r=>r.items).filter(i=>i.x<heads[0].x-8).map(i=>i.text).join(' ');
 const result=[before, 'Table columns: '+[serial,...labels].filter(Boolean).join(' | ')];
 for(let k=0;k<ids.length;k++){let start=ids[k].y,end=ids[k+1]?.y??last.y;let rowItems=items.filter(i=>i.y>=start-3&&i.y<end-3);let no=ids[k].items.find(i=>i.x<heads[0].x-8&&/^(?:\d+|[IVX]+)\.$/.test(i.text)).text;
  let cells=heads.map((h,j)=>flat(joinLines(rowItems.filter(x=>x.x>=h.x-5&&x.x<(heads[j+1]?.x??Infinity)-5))));
  result.push('Row '+no+' '+labels.map((l,j)=>l+': '+cells[j]).join('; '));
 }
 result.push(rows.filter(r=>r.y>=last.y).map(r=>r.text).join('\n'));
 return {text:result.filter(Boolean).join('\n'),table:true,uncertain:labels.some(l=>!l)};
}
function deckOptions(items){
 // A deck's PDF object order groups each option box and its continuation lines.
 // Validate the sequence and use positional page zones to exclude adjacent solutions.
 const markers=items.filter(i=>/^\s*\([a-d]\)(?:\s|$)/i.test(i.text));
 if(markers.length!==4||markers.map(i=>i.text.match(/\(([a-d])\)/i)[1].toLowerCase()).join('')!=='abcd')return null;
 const stem=items.filter(i=>i.k<markers[0].k);
 const opts=markers.map((m,j)=>flat(sourceOrder(items.filter(i=>i.k>=m.k&&i.k<(markers[j+1]?.k??Infinity))).replace(/^\s*\([a-d]\)\s*/i,'')));
 return {...tableStem(stem),opts};
}
export function explicitAnswer(text){
 const matches=[...text.matchAll(/(?:\b(?:so\s+)?the\s+answer\s+is\s*|\b(?:correct\s+answer|answer|ans\.?)\s*[:=\-]\s*)\(?\s*([a-d])\b\)?/gi)].map(m=>m[1].toLowerCase());
 let keys=[...new Set(matches)];return {answer:keys.length===1?keys[0]:'',conflict:keys.length>1};
}
function deckRecord(page,head,subject){
 let body=page.items.filter(i=>i.y>page.height*.14&&i.y<page.height*.90);
 let expl=body.find(i=>/^EXPLANATION$/i.test(i.text));let stem=expl?body.filter(i=>i.x<expl.x-7):body;
 let opt=deckOptions(stem), explanation=expl?questionText(body.filter(i=>i.x>=expl.x-7&&i.k!==expl.k)):'';
 let a=explicitAnswer(explanation);
 let footer=page.items.filter(i=>i.y>=page.height*.90).map(i=>i.text).join(' ');
 let sourceStatus=footer.match(/(?:Official answer key|Provisional[^·]*|Unofficial[^·]*|Answer key)\s*(?:·\s*UPSC Prelims\s*\d{4})?/i)?.[0]||'';
 let flags=[];if(!opt)flags.push('Option boxes could not be separated');
 if(opt?.uncertain)flags.push('Table layout requires review');
 if(page.ocr)flags.push('OCR: compare every field with the original');
 if(page.hasImages)flags.push('Image on question page: check if needed for answering');
 if(a.conflict)flags.push('Conflicting answer labels');
 return {...head,subject,subtopic:'',text:opt?.text||questionText(stem),opts:opt?.opts||['','','',''],answer:a.answer,explanation,sourceStatus,sourcePage:page.number,table:!!opt?.table,flags,ocr:!!page.ocr,sourceVerified:false};
}
function genericLines(page,layout){
 let items=page.items.filter(i=>!/^\s*(?:page\s+)?\d+\s*\/\s*\d+\s*$/i.test(i.text));
 // Recognise two independent columns only when starts are present on each side.
 let headers=items.filter(i=>/^\s*(?:Q(?:uestion)?\s*\d+\s*[.):]|\d+\.)\s*\S/i.test(i.text));
 let two=layout==='double'||(layout==='auto'&&headers.some(i=>i.x<page.width*.16)&&headers.some(i=>i.x>page.width*.5&&i.x<page.width*.65)&&!items.some(i=>i.x<page.width*.22&&i.x+i.w>page.width*.78));
 const groups=two?[items.filter(i=>i.x<page.width/2),items.filter(i=>i.x>=page.width/2)]:[items];
 return groups.flatMap(g=>lines(g).map(l=>({text:l.text,page:page.number,ocr:page.ocr,hasImages:page.hasImages})));
}
const headRe=/^\s*(?:Q(?:uestion)?\s*\.?\s*)?(\d{1,3})\s*[.):\-]\s*(.*)$/i;
const explicitRe=/^\s*Q(?:uestion)?\s*\.?\s*(\d{1,3})\s*[.):\-]?\s*(.*)$/i;
function optionSplit(s){
 let a=[...s.matchAll(/(?:^|\n)\s*(?:\(([a-d])\)|([a-d])[.):])\s*/gim)];let all=[...s.matchAll(/(?:^|\s)\(([a-d])\)\s*/gi)];if(a.length<4)a=all;
 for(let i=0;i<a.length-3;i++){let m=a.slice(i,i+4);if(m.map(x=>(x[1]||x[2]).toLowerCase()).join('')==='abcd'){return {text:s.slice(0,m[0].index).trim(),opts:m.map((x,j)=>flat(s.slice(x.index+x[0].length,m[j+1]?.index??s.length)))};}}
 return null;
}
function genericRecords(pages,subject,layout,solutions=false){
 let ls=pages.flatMap(p=>genericLines(p,layout));let explicit=ls.some(l=>explicitRe.test(l.text));let h=ls.map((l,i)=>({i,m:l.text.match(explicit?explicitRe:headRe)})).filter(x=>x.m);
 let out=[];
 for(let j=0;j<h.length;j++){let e=h[j],num=+e.m[1],end=h[j+1]?.i??ls.length,chunk=[e.m[2],...ls.slice(e.i+1,end).map(l=>l.text)].join('\n');
  // When plain numbering is used, don't cut a stem at embedded statement numbers.
  if(!explicit&&!solutions&&!optionSplit(chunk)){let target=j+1;for(;target<h.length&&target<j+20;target++){end=h[target+1]?.i??ls.length;chunk=[e.m[2],...ls.slice(e.i+1,end).map(l=>l.text)].join('\n');if(optionSplit(chunk)){j=target;break;}}}
  const a=explicitAnswer(chunk);let ai=chunk.search(/(?:^|\n)\s*(?:Answer|Ans\.?|Correct answer)\s*:/i);
  let exp=chunk.match(/(?:^|\n|\s)Explanation\s*:\s*([\s\S]*)/i)?.[1]||'';
  let o=optionSplit(ai>=0?chunk.slice(0,ai):chunk);
  let keyOnly=chunk.trim().match(/^\(?([a-d])\)?\s*$/i);let answer=a.answer||(keyOnly?.[1]?.toLowerCase()||'');
  if(solutions&&answer&&!exp&&ai>=0)exp=chunk.slice(ai).replace(/^\s*(?:Answer|Ans\.?|Correct answer)\s*:\s*\(?[a-d]\)?[^\n]*\n?/i,'').trim();
  const meta=k=>chunk.match(new RegExp('(?:^|\\n)\\s*'+k+'\\s*:\\s*([^\\n]+)','i'))?.[1]?.trim()||'';
  let yr=chunk.match(/\b(?:UPSC(?:\s+CSE)?(?:\s+\(Prelims\)|\s+Prelims)?\s*[-:]?\s*|\[)(20\d\d)\b/i)?.[1]||'';
  let sourceStatus=meta('Source answer status(?: \\(as stated\\))?')||(/\b(?:provisional|disputed|dropped|unofficial)\s+answer(?:\s+key)?\b/i.exec(chunk)?.[0]||'');
  exp=exp.split(/\n\s*(?:Subject|Topic|Subtopic|Source answer status(?: \(as stated\))?)\s*:/i)[0].trim();
  let flags=[];if(!o&&!solutions)flags.push('Options missing or ambiguous');if(a.conflict)flags.push('Conflicting answer labels');if(ls.slice(e.i,end).some(l=>l.ocr))flags.push('OCR: compare every field with the original');if(ls.slice(e.i,end).some(l=>l.hasImages))flags.push('Image on question page: check if needed for answering');
  out.push({originalNo:num,year:yr,subject:meta('Subject')||subject,topic:meta('Topic'),subtopic:meta('Subtopic'),text:o?.text||(!solutions?chunk.trim():''),opts:o?.opts||['','','',''],answer,explanation:exp,sourcePage:ls[e.i].page,sourceStatus,flags,sourceVerified:false});
 }
 return out;
}
function readRecords(pages,subject,layout,solutions){
 const deck=pages.filter(p=>deckHeader(p)).length;
 if(deck&&layout!=='single'&&layout!=='double'){
  let records=[],ignored=[];
  for(const p of pages){let h=deckHeader(p);if(h)records.push(deckRecord(p,h,subject));else ignored.push(p.number);}
  return {records,ignored,layout:'Presentation deck'};
 }
 if(solutions){
  const ls=pages.flatMap(p=>genericLines(p,layout));
  let keyEntries=[];for(const l of ls){const re=/(?:Q(?:uestion)?\s*)?(\d{1,3})\s*[.):\-]\s*\(?([a-d])\)?(?=\s|$)/gi;let ms=[...l.text.matchAll(re)];if(ms.length&&l.text.replace(re,'').trim()===''){for(const m of ms)keyEntries.push({originalNo:+m[1],year:'',subject,topic:'',subtopic:'',text:'',opts:['','','',''],answer:m[2].toLowerCase(),explanation:'',sourcePage:l.page,sourceStatus:'',flags:l.ocr?['OCR: compare every field with the original']:[],sourceVerified:false})}}
  // Only use compact-key route if no full question/explicit explanation block exists.
  const full=genericRecords(pages,subject,layout,solutions);
  if(keyEntries.length&&!full.some(r=>r.text||r.explanation))return {records:keyEntries,ignored:[],layout:'Answer key'};
  return {records:full,ignored:[],layout:layout==='double'?'Two-column text':'Numbered text'};
 }
 const records=genericRecords(pages,subject,layout,solutions);return {records,ignored:[],layout:layout==='double'?'Two-column text':'Numbered text'};
}
export function declaredCount(pages){for(const p of pages.slice(0,3)){let s=sourceOrder(p.items);let m=s.match(/\b(\d{1,3})\s+questions\s*[·|]/i)||s.match(/\b(?:total|contains)\s*[: ]\s*(\d{1,3})\s+questions/i);if(m)return +m[1]}return null;}
export function matchRecords(qr,sr,{combined=false}={}){
 const used=new Set();return qr.map((q,i)=>{
  let candidates=sr.map((s,j)=>{let opts=s.opts.every(Boolean)&&q.opts.every(Boolean),same=opts&&q.opts.every((o,k)=>norm(o)===norm(s.opts[k]));let stem=similarity(q.text,s.text);let n=q.originalNo===s.originalNo,y=q.year&&s.year&&q.year===s.year,yearConflict=q.year&&s.year&&q.year!==s.year;let score= (same?5:0)+stem*4+(n?1.5:0)+(y ? .5 : 0)+(q.topic&&s.topic===q.topic ? .25 : 0);return {s,j,score,same,stem,n,yearConflict};}).filter(x=>!used.has(x.j)&&!x.yearConflict&&((x.same&&x.stem>.72)||(x.stem>.85&&x.n)||(!x.s.text&&x.n))).sort((a,b)=>b.score-a.score);
  let m=candidates[0],flags=[...q.flags];if(!m||candidates[1]&&candidates[1].score>=m.score-.15){flags.push('Missing or ambiguous matched solution');return {...q,id:'q'+(i+1),answer:'',explanation:'',solutionPage:null,match:'Unmatched',flags};}
  used.add(m.j);
  let s=m.s,answer=s.answer; if(combined&&q.answer&&answer!==q.answer){answer='';flags.push('Conflicting answer labels');}flags.push(...s.flags.filter(f=>!f.startsWith('Option boxes')&&!f.startsWith('Image on')));
  if(s.text&&!m.same){flags.push('Options differ from the solution; check mapping');answer='';}
  if(!s.text)flags.push('Key-only match: check numbering against the source');
  if(!m.n)flags.push('Solution numbering differs; matched by content');
  if(!s.explanation)flags.push('Explanation absent in source');
  if((q.year||s.year)==='2026'||/provisional|unofficial|disputed|dropped/i.test(s.sourceStatus))flags.push('Check answer status; source claim not independently confirmed');
  return {...q,id:'q'+(i+1),year:q.year||s.year,subject:q.subject||s.subject,topic:q.topic||s.topic,subtopic:q.subtopic||s.subtopic,answer,explanation:s.explanation,solutionPage:s.sourcePage,solutionOriginalNo:s.originalNo,sourceStatus:s.sourceStatus,match:m.same?'Content + options matched':'Number / text match',flags:[...new Set(flags)]};
 });
}
export function convert(papers,solutions,{subject='Polity',layout='auto',expected=null,combined=false}={}){
 const q=readRecords(papers,subject,layout,false),s=readRecords(combined?papers:solutions,subject,layout,true);
 let records=matchRecords(q.records,s.records,{combined});
 const declared=expected||declaredCount(papers)||null;
 return {version:1,records,expected:declared,detected:q.records.length,answersDetected:s.records.filter(x=>x.answer).length,questionPages:papers.length,solutionPages:(combined?papers:solutions).length,ignoredQuestionPages:q.ignored,ignoredSolutionPages:s.ignored,layout:q.layout,sourceCountNeedsReview:!declared,unmatchedSolutions:s.records.filter(x=>!records.some(r=>r.solutionPage===x.sourcePage&&r.solutionOriginalNo===x.originalNo)).map(r=>({no:r.originalNo,page:r.sourcePage})),sourceAccepted:false};
}
export function validate(state,canEncode=()=>true){
 let seen=new Map(),numbers=new Map();const rows=state.records.map((r,i)=>{let fingerprint=norm(r.text)+'|'+r.opts.map(norm).join('|');seen.set(fingerprint,(seen.get(fingerprint)||0)+1);let key=r.originalNo+'|'+r.year; numbers.set(key,(numbers.get(key)||0)+1);return {r,i,fingerprint,key}});
 let errors=0,warnings=0,verified=0,duplicates=0,missingAnswers=0,missingOpts=0,missingExplanations=0,unmatched=0;
 const result=rows.map(({r,i,fingerprint,key})=>{let e=[],w=[...(r.flags||[])];if(!clean(r.text))e.push('Missing question');if(r.opts.length!==4||r.opts.some(x=>!clean(x))){e.push('Missing options');missingOpts++}if(!/^[a-d]$/.test(r.answer)){e.push('Missing or conflicting answer');missingAnswers++}if(!clean(r.explanation)){missingExplanations++;w.push('Explanation missing')}if(seen.get(fingerprint)>1){e.push('Duplicate question');duplicates++}if(numbers.get(key)>1)w.push('Repeated original number; verify year / identity');if(r.match==='Unmatched')unmatched++;if(!canEncode([r.text,...r.opts,r.explanation,r.subject,r.topic,r.subtopic,r.sourceStatus].join(' ')))e.push('Unsupported characters or script for direct PDF export');
  if(!r.sourceVerified&&w.length)warnings++; if(e.length)errors++; if(r.sourceVerified&&!e.length)verified++;return {i,errors:e,warnings:[...new Set(w)],state:e.length?'invalid':(!r.sourceVerified&&w.length)?'review':'valid'};
 });
 const countOK=Number.isInteger(+state.expected)&&+state.expected>0&&+state.expected===state.records.length;
 return {rows:result,total:rows.length,errors,warnings,verified,duplicates,missingAnswers,missingOpts,missingExplanations,unmatched,countOK,structural:rows.length-errors,matched:rows.filter(({r})=>/^[a-d]$/.test(r.answer)).length,ready:!!rows.length&&countOK&&!errors&&!warnings&&(!state.unmatchedSolutions?.length||state.sourceAccepted)&&!!state.sourceAccepted};
}
