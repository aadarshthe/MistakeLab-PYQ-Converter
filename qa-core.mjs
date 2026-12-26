import {pdfLines,vrPage,draftCheck} from './compat.mjs';
import {questionStem} from './pdf-export.mjs';
const normalized=s=>String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim();
export async function pdfVariants(lib,buffer){
 let doc=await lib.getDocument({data:new Uint8Array(buffer),useSystemFonts:true}).promise,variants=[[],[],[],[]];
 try{for(let i=1;i<=doc.numPages;i++){let p=await doc.getPage(i),v=p.getViewport({scale:1}),c=await p.getTextContent(),body=c.items.filter(x=>x.transform[5]>v.height*.085&&x.transform[5]<v.height*.94);
 variants[0].push(pdfLines(c.items));variants[1].push(pdfLines(body));variants[2].push(pdfLines(body.filter(x=>x.transform[4]<v.width/2))+'\n'+pdfLines(body.filter(x=>x.transform[4]>=v.width/2)));variants[3].push(vrPage(c.items,v.width,v.height));p.cleanup();}
 return variants.map(v=>v.join('\n'));}finally{await doc.destroy();}
}
export async function roundTrip(lib,q,s,records){
 const [p,sol]=await Promise.all([pdfVariants(lib,q),pdfVariants(lib,s)]),n=records.length;let output=[];
 for(const [mode,papers,manual] of [['Single column',[p[0],p[1]],n],['Automatic',p,n],['Automatic count',p,'']]){
 try{let draft=draftCheck(papers,sol,manual),bad=[];for(let i=0;i<n;i++){let a=draft.qs[i],r=records[i],why=[];
 if(!a||normalized(a.text)!==normalized(questionStem(r)))why.push('question text');
 if(!a||!(a.opts?.length===4)||a.opts.some((o,j)=>normalized(o)!==normalized(r.opts[j])))why.push('options');
 if(a?.key!=='abcd'.indexOf(r.answer))why.push('answer');
 if(normalized(a?.subject)!==normalized(r.subject||'Unclassified'))why.push('subject');
 if(normalized(a?.chapter)!==normalized(r.topic||'Unclassified'))why.push('topic');
 if(normalized(a?.topic)!==normalized(r.subtopic||'Unclassified — review'))why.push('subtopic');
 if(r.explanation&&!normalized(a?.explanation).includes(normalized(r.explanation)))why.push('explanation');
 if(why.length)bad.push('Q'+(i+1)+': '+why.join(', '));}
 output.push({mode,count:draft.count,complete:n-bad.length,expected:n,bad,message:draft.message});}
 catch(e){output.push({mode,count:0,complete:0,expected:n,bad:[e.message]});}}
 return {passed:output.every(x=>x.complete===n&&x.count===n),modes:output};
}
