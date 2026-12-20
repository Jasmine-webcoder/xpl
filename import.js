/* XP Life: reading .md, .txt, .docx and .pdf outlines for "Import a file" in the skill tree.
   Turns a file into lines ({t:'h'|'li'|'p', l: level, x: text}), then buildOutline() into topics and skills.
   Loaded before the main script; pdf.js (vendor/pdfjs) itself only loads when a PDF is picked. */
/* ---------- import a .md, .docx or .pdf outline as a skill tree ----------
   Headings become topics, bullets become skills, indented bullets become sub-skills, "20h" sets hours. */
const IMPORT_MAX=200;
const cleanMd=x=>String(x).replace(/^\[[ xX]\]\s*/,'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/<[^>]+>/g,'')
  .replace(/(\*\*|__)(.+?)\1/g,'$2').replace(/(\*|_)(.+?)\1/g,'$2').replace(/`([^`]*)`/g,'$1').replace(/\s+/g,' ').trim();
// Markdown → [{t:'h'|'li'|'p', l: level, x: text}]
function mdLines(txt){const out=[];let code=false,stack=[];
  for(const raw of String(txt).replace(/\r/g,'').split('\n')){
    if(/^\s*(```|~~~)/.test(raw)){code=!code;continue}if(code)continue;
    const h=raw.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);if(h){out.push({t:'h',l:h[1].length,x:cleanMd(h[2])});stack=[];continue}
    const li=raw.match(/^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$/);
    if(li){const ind=li[1].replace(/\t/g,'    ').length;while(stack.length&&ind<stack[stack.length-1])stack.pop();if(!stack.length||ind>stack[stack.length-1])stack.push(ind);out.push({t:'li',l:stack.length-1,x:cleanMd(li[2])});continue}
    const p=raw.trim();if(p&&!/^(-{3,}|\*{3,}|_{3,}|>|\|)/.test(p)){out.push({t:'p',l:0,x:cleanMd(p)});stack=[]}}
  return out.filter(o=>o.x)}
// .docx: read word/document.xml from the zip (no library: the browser's own deflate), then headings, list levels and text
async function unzipText(buf,name){const u8=new Uint8Array(buf),v=new DataView(buf),dec=new TextDecoder();let e=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('not a zip');let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true);
  for(let i=0;i<n&&v.getUint32(p,true)===0x02014b50;i++){const meth=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),fl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    if(dec.decode(u8.subarray(p+46,p+46+fl))===name){const st=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),data=u8.slice(st,st+cs);
      if(meth===0)return dec.decode(data);if(meth!==8||!window.DecompressionStream)throw new Error('unsupported compression');
      return dec.decode(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}
    p+=46+fl+xl+cl}
  throw new Error('no '+name)}
function docxLines(xml){const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',d=new DOMParser().parseFromString(xml,'application/xml'),out=[];
  const val=(p,tag)=>{const el=p.getElementsByTagNameNS(W,tag)[0];return el?(el.getAttributeNS(W,'val')||el.getAttribute('w:val')):null};
  for(const p of d.getElementsByTagNameNS(W,'p')){const x=cleanMd([...p.getElementsByTagNameNS(W,'t')].map(t=>t.textContent).join(''));if(!x)continue;
    const st=val(p,'pStyle')||'',hm=st.match(/heading\s?(\d)/i),ol=val(p,'outlineLvl'),ilvl=val(p,'ilvl'),lb=st.match(/^list\s?(?:bullet|number|paragraph)\s?(\d)?$/i);
    if(/^title$/i.test(st))out.push({t:'h',l:0,x,title:true});
    else if(hm)out.push({t:'h',l:+hm[1],x});else if(ol!=null&&+ol<9)out.push({t:'h',l:+ol+1,x});
    else if(ilvl!=null)out.push({t:'li',l:+ilvl,x});else if(lb)out.push({t:'li',l:lb[1]?+lb[1]-1:0,x});
    else out.push({t:'p',l:0,x})}
  return out}
// .pdf: pdf.js (vendor/pdfjs, loaded only when a PDF is picked) gives positioned text. Bigger text becomes headings,
// bullet and numbered lines become list items (their indent sets the level), and wrapped lines join the item above.
// A PDF with no bullets but with bookmarks uses the bookmarks instead.
let PDFJS=null;
async function pdfLib(){if(!PDFJS){const m=await import(new URL('vendor/pdfjs/pdf.min.js',location.href).href);m.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.js',location.href).href;PDFJS=m}return PDFJS}
const PDF_BULLET=/^(?:[•◦▪▫‣∙·●○■□▶►➢✓✔\uF000-\uF0FF]\s*|[–—*-]\s+|\(?\d{1,3}[.)]\s+|\(?[a-zA-Z][.)]\s+)/;
async function pdfLines(buf){const lib=await pdfLib(),task=lib.getDocument({data:new Uint8Array(buf),isEvalSupported:false}),rows=[];
  try{const doc=await task.promise;
    for(let pn=1;pn<=Math.min(doc.numPages,80);pn++){const pg=await doc.getPage(pn),tc=await pg.getTextContent(),lines=[];
      for(const it of tc.items){if(!it.str||!it.str.trim())continue;const t=it.transform,x=t[4],y=t[5],size=Math.round(Math.hypot(t[2],t[3])*10)/10||it.height||0;
        const st=tc.styles[it.fontName]||{},bold=/bold|black|heavy|semibold/i.test((it.fontName||'')+' '+(st.fontFamily||''));
        let L=lines.find(l=>Math.abs(l.y-y)<=Math.max(2,size*.3));if(!L){L={y,parts:[]};lines.push(L)}L.parts.push({x,w:it.width||0,s:it.str,size,bold})}
      lines.sort((a,b)=>b.y-a.y);
      for(const L of lines){L.parts.sort((a,b)=>a.x-b.x);let txt='',end=null;
        for(const q of L.parts){if(end!=null&&q.x-end>q.size*.2&&!/\s$/.test(txt)&&!/^\s/.test(q.s))txt+=' ';txt+=q.s;end=q.x+q.w}
        const x=txt.replace(/\s+/g,' ').trim();if(!x)continue;
        rows.push({page:pn,x:L.parts[0].x,size:Math.max(...L.parts.map(q=>q.size)),bold:L.parts.every(q=>q.bold),txt:x})}}
    // drop page numbers and running headers/footers (the same line on most pages)
    const pages=new Set(rows.map(r=>r.page)).size,seen={};for(const r of rows)(seen[r.txt]||(seen[r.txt]=new Set)).add(r.page);
    const body=rows.filter(r=>!/^(page\s*)?\d{1,4}(\s*(of|\/)\s*\d{1,4})?$/i.test(r.txt)&&!(pages>=2&&seen[r.txt].size>=Math.max(2,Math.ceil(pages*.6))));
    if(!body.length){const ol=await doc.getOutline().catch(()=>null);if(ol&&ol.length)return pdfOutline(ol);const e=new Error('no text');e.noText=true;throw e}
    // body text size = the size with the most characters; noticeably bigger text = headings, biggest = level 1
    const w={};for(const r of body)w[r.size]=(w[r.size]||0)+r.txt.length;const base=+Object.keys(w).sort((a,b)=>w[b]-w[a])[0];
    const hs=[...new Set(body.filter(r=>r.size>=base*1.15&&r.txt.length<=90).map(r=>r.size))].sort((a,b)=>b-a).slice(0,4);
    // the page's left margin (headings count: a PDF may have no plain paragraphs); short lines indented past it are
    // list items even when the bullet is drawn as a shape, not text
    const mx=Math.min(...body.map(r=>r.x));
    const isLi=r=>r.size<base*1.15&&(PDF_BULLET.test(r.txt)||(r.x>mx+8&&r.txt.length<=70));
    const out=[];let prev=null,st=[];   // st: x of each open list level
    for(const r of body){const hl=hs.indexOf(r.size);
      if(hl>=0&&r.txt.length<=90){out.push(prev={t:'h',l:hl+1,x:cleanMd(r.txt)});st=[];continue}
      const g=PDF_BULLET.test(r.txt);
      if(!g&&prev&&prev.t==='li'&&prev.g&&r.x>prev.ex+2&&r.page===prev.pg&&r.size<base*1.15){prev.x=cleanMd(prev.x+' '+r.txt);continue}   // a bullet's wrapped line
      if(isLi(r)){while(st.length&&st[st.length-1]>r.x+4)st.pop();if(!st.length||r.x>st[st.length-1]+4)st.push(r.x);
        out.push(prev={t:'li',l:st.length-1,x:cleanMd(r.txt.replace(PDF_BULLET,'')),ex:r.x,pg:r.page,g});continue}
      st=[];
      if(r.bold&&r.txt.length<=60&&!/[.:,;]$/.test(r.txt)){out.push(prev={t:'h',l:hs.length+1,x:cleanMd(r.txt)});continue}   // a bold line on its own: a small heading
      if(prev&&prev.t==='p'&&!/[.!?:]$/.test(prev.x)){prev.x=cleanMd(prev.x+' '+r.txt);continue}   // join a paragraph's lines
      out.push(prev={t:'p',l:0,x:cleanMd(r.txt)})}
    if(!out.some(o=>o.t==='li')){const ol=await doc.getOutline().catch(()=>null);if(ol&&ol.length)return pdfOutline(ol)}
    return out.filter(o=>o.x).map(({t,l,x})=>({t,l,x}))}
  finally{task.destroy()}}
// PDF bookmarks: entries with sub-entries become topics, the rest skills
function pdfOutline(ol){const out=[];const walk=(items,d)=>{for(const it of items){const x=cleanMd(it.title||'');const kids=it.items||[];
    if(kids.length){if(x)out.push({t:'h',l:d+1,x});walk(kids,d+1)}else if(x)out.push(d?{t:'li',l:0,x}:{t:'h',l:1,x})}};
  walk(ol,0);return out}
const hoursIn=x=>{const m=x.match(/(?:^|\s|\()(\d{1,4}(?:[.,]\d{1,2})?)\s?(?:h|hr|hrs|hours?)\b\)?/i);if(!m)return{name:x,hours:null};
  const h=Math.round(parseFloat(m[1].replace(',','.'))*2)/2;return{name:x.replace(m[0],' ').replace(/\s{2,}/g,' ').replace(/[\s:–—-]+$/,'').trim()||x,hours:h>=.5&&h<=10000?h:null}};
// lines → {title, items:[{key, kind:'topic'|'skill', name, hours, parent}]}
function buildOutline(lines,fallback){let title='';const items=[];let k=0;
  const ti=lines.findIndex(o=>o.title);if(ti>=0){title=lines[ti].x;lines=lines.filter((_,i)=>i!==ti)}
  const hs=lines.filter(o=>o.t==='h');
  if(!title&&hs.length){const min=Math.min(...hs.map(o=>o.l)),tops=hs.filter(o=>o.l===min);if(tops.length===1&&lines.indexOf(tops[0])===lines.findIndex(o=>o.t==='h')){title=tops[0].x;lines=lines.filter(o=>o!==tops[0])}}
  const hasLi=lines.some(o=>o.t==='li');let hst=[],lst=[];
  for(const o of lines){if(items.length>=IMPORT_MAX)break;
    if(o.t==='h'){while(hst.length&&hst[hst.length-1].l>=o.l)hst.pop();const it={key:++k,kind:'topic',name:o.x.slice(0,60),hours:null,parent:hst.length?hst[hst.length-1].key:null};items.push(it);hst.push({l:o.l,key:it.key});lst=[];continue}
    if(o.t==='p'&&(hasLi||o.x.length>80))continue;
    const lv=o.t==='li'?o.l:0,{name,hours}=hoursIn(o.x),par=lv>0&&lst[lv-1]?lst[lv-1]:hst.length?hst[hst.length-1].key:null;
    const it={key:++k,kind:'skill',name:name.slice(0,60),hours,parent:par};items.push(it);lst[lv]=it.key;lst.length=lv+1}
  return{title:(title||fallback||'Imported goal').slice(0,60),items}}
async function readOutline(file){const fallback=file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim();
  if(/\.docx$/i.test(file.name))return buildOutline(docxLines(await unzipText(await file.arrayBuffer(),'word/document.xml')),fallback);
  if(/\.pdf$/i.test(file.name)||file.type==='application/pdf')return buildOutline(await pdfLines(await file.arrayBuffer()),fallback);
  return buildOutline(mdLines(await file.text()),fallback)}
