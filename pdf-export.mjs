// Searchable Unicode PDF 1.7: embedded TrueType font, width table, CID mapping and ToUnicode.
// Latin, Greek and supported symbols; no shaping for complex scripts (guarded).
const enc=new TextEncoder(), bytes=s=>typeof s==='string'?enc.encode(s):s;
function concat(parts){let out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0)),off=0;for(const p of parts){out.set(p,off);off+=p.length}return out}
export function canEncode(s,metrics){return !/[\u0590-\u0dff\u1780-\u17ff]/u.test(s)&&[...String(s)].every(c=>c==='\n'||c==='\r'||c==='\t'||metrics.glyphs[c.codePointAt(0)]);}
const hex=n=>n.toString(16).padStart(4,'0').toUpperCase();
const a4=[595.28,841.89], margin=54,maxWidth=a4[0]-margin*2;
function width(s,m,size){return [...s].reduce((n,c)=>n+(m.glyphs[c.codePointAt(0)]?.[1]??0),0)*size/1000}
function wrap(s,m,size){let out=[];for(const para of String(s).replace(/\t/g,' ').split('\n')){let line='';for(let w of para.trim().split(/\s+/)){if(!w)continue;if(width(w,m,size)>maxWidth){if(line){out.push(line);line=''}let bit='';for(let c of w){if(width(bit+c,m,size)>maxWidth){out.push(bit);bit=''}bit+=c}line=bit;continue}let t=line?line+' '+w:w;if(width(t,m,size)>maxWidth){out.push(line);line=w}else line=t}out.push(line)}return out}
export function pdf(blocks,font,metrics,{size=11,leading=16}={}){
 let pages=[],current=[],y=a4[1]-margin;const used=new Set();
 function newPage(){if(current.length)pages.push(current);current=[];y=a4[1]-margin}
 for(const block of blocks){let normalized=String(block).replace(/\r/g,'');if(!canEncode(normalized,metrics))throw Error('PDF export contains unsupported characters. Correct them in review or use the text/JSON backup.');
  let ls=wrap(normalized,metrics,size);if(ls.length*leading<a4[1]-2*margin&&y-ls.length*leading<margin)newPage();
  for(let line of ls){if(y<margin)newPage();if(line){let code='';for(let c of line){let u=c.codePointAt(0);used.add(u);code+=hex(u)}current.push('BT /F1 '+size+' Tf 1 0 0 1 '+margin+' '+y.toFixed(2)+' Tm <'+code+'> Tj ET')}y-=leading;} y-=leading*.7;
 }newPage();if(!pages.length)pages=[[]];
 let objs=[null],add=o=>{objs.push(o);return objs.length-1},str=s=>bytes(s),stream=(b,extra='')=>concat([str('<< /Length '+b.length+' '+extra+' >>\nstream\n'),b,str('\nendstream')]);
 let catalog=add(null),pageTree=add(null);
 const fontFile=add(stream(font,'/Length1 '+font.length));
 const desc=add(str('<< /Type /FontDescriptor /FontName /DejaVuSans /Flags 32 /FontBBox ['+metrics.bbox.join(' ')+'] /ItalicAngle 0 /Ascent '+metrics.ascent+' /Descent '+metrics.descent+' /CapHeight 730 /StemV 80 /FontFile2 '+fontFile+' 0 R >>'));
 let codes=[...used].sort((a,b)=>a-b),cidMap=new Uint8Array((Math.max(0,...codes)+1)*2),widths=[];
 for(let cp of codes){let [gid,w]=metrics.glyphs[cp];cidMap[cp*2]=gid>>8;cidMap[cp*2+1]=gid&255;widths.push(cp+' ['+w+']')}
 const cid=add(stream(cidMap));
 const descendant=add(str('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /DejaVuSans /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+desc+' 0 R /DW 600 /W ['+widths.join(' ')+'] /CIDToGIDMap '+cid+' 0 R >>'));
 let cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /DejaVuUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
 for(let i=0;i<codes.length;i+=100){const cs=codes.slice(i,i+100);cmap+=cs.length+' beginbfchar\n'+cs.map(n=>'<'+hex(n)+'> <'+hex(n)+'>').join('\n')+'\nendbfchar\n'}
 cmap+='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';const unicode=add(stream(str(cmap)));
 const f=add(str('<< /Type /Font /Subtype /Type0 /BaseFont /DejaVuSans /Encoding /Identity-H /DescendantFonts ['+descendant+' 0 R] /ToUnicode '+unicode+' 0 R >>'));
 let ids=[];for(const page of pages){let content=add(stream(str(page.join('\n'))));ids.push(add(str('<< /Type /Page /Parent '+pageTree+' 0 R /MediaBox [0 0 '+a4.join(' ')+'] /Resources << /Font << /F1 '+f+' 0 R >> >> /Contents '+content+' 0 R >>')))}
 objs[catalog]=str('<< /Type /Catalog /Pages '+pageTree+' 0 R >>');objs[pageTree]=str('<< /Type /Pages /Count '+ids.length+' /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] >>');
 let pieces=[str('%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n')],offsets=[0],pos=pieces[0].length;
 for(let i=1;i<objs.length;i++){offsets.push(pos);let block=concat([str(i+' 0 obj\n'),objs[i],str('\nendobj\n')]);pieces.push(block);pos+=block.length}
 let xref='xref\n0 '+objs.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objs.length+' /Root '+catalog+' 0 R >>\nstartxref\n'+pos+'\n%%EOF\n';pieces.push(str(xref));return concat(pieces);
}
export const questionStem=r=>(r.year?'[UPSC Prelims '+r.year+'] ':'')+r.text;
export function questionBlock(r,i){return 'Q'+(i+1)+'. '+questionStem(r)+'\n'+r.opts.map((o,j)=>'('+'abcd'[j]+') '+o).join('\n')}
export function explanationText(r){return (r.explanation||'')+(r.sourceStatus?'\nSource answer status (as stated): '+r.sourceStatus:'')+(r.year==='2026'?'\nAnswer status: supplied source only; not independently verified.':'')}
export function solutionBody(r){return 'Answer: '+(/^[a-d]$/.test(r.answer)?'('+r.answer+')':'[missing]')+'\nExplanation:\n'+explanationText(r)+'\nSubject: '+(r.subject||'Unclassified')+'\nTopic: '+(r.topic||'Unclassified')+'\nSubtopic: '+(r.subtopic||'Unclassified — review')}
export const solutionBlock=(r,i)=>'Q'+(i+1)+'.\n'+solutionBody(r);
export const combinedBlock=(r,i)=>questionBlock(r,i)+'\n'+solutionBody(r);
export function keyBlock(r,i){return (i+1)+'. '+(r.answer||'?').toUpperCase()}
export function reportBlocks(state,v,compat,mode){return ['MistakeLab PYQ Converter | Validation report', 'Export type: '+mode+'\nQuestion source: '+(state.questionName||'Unknown')+'\nSolution source: '+(state.solutionName||'Unknown')+'\nInput page counts: '+state.questionPages+' / '+state.solutionPages+'\nExpected: '+(state.expected??'Not confirmed')+'\nQuestions detected: '+state.detected+'\nExport records: '+v.total+'\nOptions present: '+state.records.reduce((n,r)=>n+r.opts.filter(o=>o.trim()).length,0)+'\nAnswers detected: '+state.answersDetected+'\nFinal answer fields present: '+v.matched+'\nDuplicate records: '+v.duplicates+'\nIncomplete: '+v.errors+'\nManual review pending: '+v.warnings+'\nUser-reviewed: '+v.verified+'\nAll source pages/accounting confirmed: '+(state.sourceAccepted?'Yes':'No')+'\nV63.1 parser round trip: '+compat+'\nLive MistakeLab import: not performed by converter.\nAnswer correctness: source-backed, not independently verified.', 'Ignored question pages: '+(state.ignoredQuestionPages?.join(', ')||'None')+'\nIgnored solution pages: '+(state.ignoredSolutionPages?.join(', ')||'None')+'\nUnmatched solution pages: '+(state.unmatchedSolutions?.map(x=>'Q'+x.no+' p'+x.page).join(', ')||'None'), ...state.records.map((r,i)=>'Record '+(i+1)+' | Original Q'+r.originalNo+' | '+(r.year||'Year not stated')+' | '+(r.topic||'Topic not stated')+'\nQuestion page '+(r.sourcePage||'manual')+' / solution page '+(r.solutionPage||'unmatched')+' | Answer '+(r.answer||'missing').toUpperCase()+' | '+r.match+'\n'+[...v.rows[i].errors,...v.rows[i].warnings].join('; ')+(r.sourceVerified?' [source reviewed]':''))]}
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
const crc32=b=>{let c=0xffffffff;for(let x of b)c=crcTable[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0};
// ZIP stored entries; small, deterministic, no compression dependencies.
export function zip(files){let locals=[],centrals=[],offset=0;const h=(len)=>{let b=new Uint8Array(len);return [b,new DataView(b.buffer)]};for(let [name,value] of Object.entries(files)){let n=bytes(name),b=bytes(value),crc=crc32(b);let [l,v]=h(30);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);locals.push(l,n,b);let [c,w]=h(46);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint32(16,crc,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);centrals.push(c,n);offset+=l.length+n.length+b.length;}
 let central=concat(centrals),[e,v]=h(22);v.setUint32(0,0x06054b50,true);v.setUint16(8,Object.keys(files).length,true);v.setUint16(10,Object.keys(files).length,true);v.setUint32(12,central.length,true);v.setUint32(16,offset,true);return concat([...locals,central,e]);}
