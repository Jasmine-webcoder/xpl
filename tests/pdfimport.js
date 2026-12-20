// v55: import a PDF outline into a goal's skill tree (text sizes, bullets, bookmarks, errors)
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));const sp=__dirname;
const CSS='<style>body{font-family:Arial,sans-serif;font-size:12pt}h1{font-size:26pt}h2{font-size:18pt}h3{font-size:14pt}</style>';
// A plan with headings, bullets, nested bullets, a numbered list, hours, a long intro paragraph, page numbers and a second page.
const PLAN=`${CSS}<h1>Learn Piano</h1><p>This plan covers the basics first and then a few songs. It is meant to take a few months of steady practice at home.</p>
<h2>Basics</h2><ul><li>Posture 3h</li><li>Scales 20h<ul><li>C major</li><li>G major 1.5 hours</li></ul></li></ul>
<h2 style="break-before:page">Songs</h2><ol><li>Morning tune</li><li>Evening waltz 12h</li></ol>`;
// Only headings and paragraphs, no bullets: the bookmarks give the tree.
// Typed bullets (• and –) with a long item that wraps to a second line.
const TYPED=`${CSS}<h1>Running</h1><div style="width:220px">${['• Easy runs three times a week to build up a base 30h','• Hills','<span style="padding-left:24px">– Short hill repeats</span>'].map(t=>`<p style="padding-left:14px;text-indent:-14px;margin:4px 0">${t}</p>`).join('')}</div>`;
const BOOK=`${CSS}<h1>Cooking</h1><h2>Knife skills</h2><h3>Dicing</h3><p>Cut evenly.</p><h3>Julienne</h3><p>Thin strips.</p><h2>Baking</h2><h3>Bread</h3><p>Knead well.</p>`;
(async()=>{const b=await chromium.launch(),srv=await H.serve(8765),errs=[];const URL='http://localhost:8765/';
  const mk=await b.newPage();const pdf=async(html,o={})=>{await mk.setContent(html);return mk.pdf({format:'A4',...o})};
  const plan=await pdf(PLAN,{displayHeaderFooter:true,headerTemplate:'<div style="font-size:9px;width:100%;text-align:center">My study notes</div>',footerTemplate:'<div style="font-size:9px;width:100%;text-align:center"><span class="pageNumber"></span></div>',margin:{top:'60px',bottom:'60px'}});
  const book=await pdf(BOOK,{outline:true,tagged:true});
  const typed=await pdf(TYPED);
  const listOnly=await pdf(`${CSS}<h1>Learn Piano</h1><h2>Basics</h2><ul><li>Posture 3h</li><li>Scales 20h<ul><li>C major</li></ul></li></ul>`);   // no plain paragraph anywhere
  const blank=await pdf('<div style="width:300px;height:300px;background:#4a8"></div>');
  await mk.close();
  const file=(name,buffer)=>({name,mimeType:'application/pdf',buffer});
  for(const ph of [false,true]){const tag=ph?'phone':'desktop';
    const db=H.makeDB();const p=await H.device(b,db,ph?{errs,signedIn:true,w:390,h:844,touch:true,scale:2}:{errs,signedIn:true,w:1280,h:860});await p.goto(URL);await wait(700);
    await p.evaluate(()=>{const t=dkey();S.skills=[{id:'p1',name:'Piano',emoji:'🎹',color:'#e46bff',minutes:0,createdAt:addDays(t,-3),penalizedThrough:t,attrs:[],asc:{}}];
      S.trees=[{id:'t1',goal:'Music',emoji:'🎯',color:'#e46bff',createdAt:t,doneAt:null,nodes:[]}];save();UI.view='tree';UI.treeId=null;render()});await wait(300);
    ok(((await p.getAttribute('[data-act=tg-import]','title'))||'').includes('.pdf'),tag+': Import button mentions .pdf');
    await p.click('[data-act=tg-import]');await wait(200);
    ok((await p.getAttribute('.sheet .imp-file','accept')).includes('.pdf'),tag+': file picker accepts .pdf');
    if(!ph){const o=await p.evaluate(async a=>buildOutline(await pdfLines(new Uint8Array(a).buffer),'x'),[...typed]);const by=n=>o.items.find(i=>i.name===n)||{};
      ok(o.title==='Running'&&by('Easy runs three times a week to build up a base').hours===30&&by('Short hill repeats').parent===by('Hills').key&&o.items.length===3,'typed bullets: wrapped line joined, dash nested under its bullet '+JSON.stringify(o))}
    if(!ph){const o=await p.evaluate(async a=>buildOutline(await pdfLines(new Uint8Array(a).buffer),'x'),[...listOnly]);const by=n=>o.items.find(i=>i.name===n)||{};
      ok(o.items.filter(i=>i.kind==='skill').length===3&&by('Posture').hours===3&&by('C major').parent===by('Scales').key,'headings and bullets only (no paragraph): every bullet still a skill '+JSON.stringify(o.items.map(i=>i.name)))}
    // ---- plan.pdf into a new goal
    await p.setInputFiles('.sheet .imp-file',file('plan.pdf',plan));await wait(2500);
    const cnt=await p.textContent('.imp-count');ok(cnt.includes('6 skills and 2 topics'),tag+': PDF preview counts: '+cnt);
    ok(await p.inputValue('.sheet input[name=goal]')==='Learn Piano',tag+': goal name from the big top heading');
    const prev=await p.textContent('.imp-prev');ok(!/My study notes|\b1\b\s*$/.test(prev)&&!prev.includes('This plan covers'),tag+': page header, page numbers and long intro left out');
    if(ph)await p.screenshot({path:sp+'/pdf-import-phone.png'});
    await p.selectOption('.sheet select[name=sk]','p1');await p.click('.sheet [value=ok]');await wait(500);
    const g=await p.evaluate(()=>{const tr=S.trees.find(t=>t.goal==='Learn Piano');if(!tr)return null;const by=n=>tr.nodes.find(x=>x.name===n);const par=n=>(tr.nodes.find(x=>x.id===(by(n)||{}).parentId)||{}).name||null;
      return{topics:tr.nodes.filter(x=>x.kind==='topic').map(x=>x.name),posture:(by('Posture')||{}).hours,scales:[(by('Scales')||{}).hours,par('Scales')],cmaj:par('C major'),gmaj:[(by('G major')||{}).hours,par('G major')],waltz:[(by('Evening waltz')||{}).hours,par('Evening waltz')],tune:par('Morning tune'),link:(by('Posture')||{}).skillId}});
    ok(g&&JSON.stringify(g.topics)==='["Basics","Songs"]',tag+': headings → topics '+JSON.stringify(g&&g.topics));
    ok(g&&g.posture===3&&g.scales[0]===20&&g.scales[1]==='Basics'&&g.cmaj==='Scales'&&g.gmaj[0]===1.5&&g.gmaj[1]==='Scales',tag+': bullets → skills, nesting and hours '+JSON.stringify(g));
    ok(g&&g.waltz[0]===12&&g.waltz[1]==='Songs'&&g.tune==='Songs'&&g.link==='p1',tag+': numbered list on page 2 under its topic, linked to the chosen skill');
    await p.click('#utoast button');await wait(200);ok(!(await p.evaluate(()=>S.trees.some(t=>t.goal==='Learn Piano'))),tag+': Undo removes the imported goal');
    // ---- bookmarks-only PDF into this goal
    await p.evaluate(()=>{UI.view='tree';UI.treeId='t1';render();importSheet(S.trees[0])});await wait(200);
    await p.setInputFiles('.sheet >> nth=-1 >> .imp-file',file('cooking.pdf',book));await wait(2500);
    const c2=await p.textContent('.sheet >> nth=-1 >> .imp-count');ok(c2.includes('3 skills and 2 topics'),tag+': bookmarks PDF counts: '+c2);
    await p.click('.sheet >> nth=-1 >> [value=ok]');await wait(500);
    const k=await p.evaluate(()=>{const tr=S.trees[0],by=n=>tr.nodes.find(x=>x.name===n);const par=n=>(tr.nodes.find(x=>x.id===(by(n)||{}).parentId)||{}).name||null;return{topics:tr.nodes.filter(x=>x.kind==='topic').map(x=>x.name),dice:par('Dicing'),jul:par('Julienne'),bread:par('Bread')}});
    ok(JSON.stringify(k.topics)==='["Knife skills","Baking"]'&&k.dice==='Knife skills'&&k.jul==='Knife skills'&&k.bread==='Baking',tag+': bookmarks → topics and skills '+JSON.stringify(k));
    // ---- errors
    await p.evaluate(()=>importSheet(S.trees[0]));await wait(200);
    await p.setInputFiles('.sheet >> nth=-1 >> .imp-file',file('bad.pdf',Buffer.from('this is not a pdf')));await wait(1500);
    ok((await p.textContent('.sheet >> nth=-1 >> .imp-err')).includes('Couldn’t read this PDF'),tag+': broken PDF: friendly error');
    await p.setInputFiles('.sheet >> nth=-1 >> .imp-file',file('scan.pdf',blank));await wait(2000);
    ok((await p.textContent('.sheet >> nth=-1 >> .imp-err')).includes('no text to read'),tag+': PDF with no text: says it may be a scan');
    ok(await p.locator('.sheet >> nth=-1 >> .imp-opts').isHidden(),tag+': no preview after an error');
    await p.context().close()}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
