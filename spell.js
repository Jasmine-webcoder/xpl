// Spell check (US English), offline: a word it doesn't know gets a red wavy line, and tapping it offers fixes. Nothing changes by itself.
// words.txt (made by tools/words.mjs) has one line per level, from the most common words to the rarest. Your own words are S.words.
//   Spell.on(box, skip)  checks a text box; skip() gives the {s,e} stretches to leave alone (typed dates, !hard…)
//   Spell.scan(root)     checks every box marked with data-sp
//   Spell.draw(box)      after changing a box's text in code (growTA() calls it)
const Spell=(()=>{
  let levels=null,masks=null,loading=null;
  const enabled=()=>S.settings.spell!==false;
  const fold=w=>w.normalize('NFD').replace(/\p{M}/gu,'').replace(/’/g,"'");
  const mine=w=>Object.keys(S.words||{}).some(x=>fold(x).toLowerCase()===w);

  /* ---- the list ---- */
  const mask=w=>{let m=0;for(let i=0;i<w.length;i++){const c=w.charCodeAt(i)|32;if(c>96&&c<123)m|=1<<(c-97)}return m};
  function load(){return loading||(loading=fetch('words.txt').then(r=>{if(!r.ok)throw new Error(r.status);return r.text()}).then(t=>{const m=new Map();
      t.trim().split('\n').forEach((l,level)=>{for(const w of l.split(' ')){m.set(w,level);
        // names may be typed small ("monday", "netflix"), but the short ones look too much like slips ("Jun", "Ont")
        const s=w.toLowerCase();if(s!==w&&!m.has(s)&&w.length>3)m.set(s,w)}});   // a small name points at its spelling
      levels=m;drawAll()}).catch(e=>{loading=null;console.warn('spell check: no word list',e)}))}
  function known(word){const w=fold(word),s=w.toLowerCase().replace(/'s?$/,'');
    return levels.has(w)||levels.has(s)||levels.has(w.toLowerCase())||levels.has(w.replace(/'s?$/,''))||mine(w.toLowerCase())||mine(s)}

  /* ---- finding wrong words ---- */
  // Skipped: links, emails, file names, #tags, !hard, @names, anything with a digit, CAPITALS, camelCase, and other alphabets.
  const SKIP=/\S*(?:\/\/|@|\.(?=\p{L}{2}))\S*|[#!]\S+|\S*[\d_]\S*/gu,WORD=/\p{L}[\p{L}\p{M}'’]*/gu;
  function wrong(text,skip=[]){if(!levels)return[];const off=[...skip,...[...text.matchAll(SKIP)].map(m=>({s:m.index,e:m.index+m[0].length}))],out=[];
    for(const m of text.matchAll(WORD)){const w=m[0].replace(/['’]+$/,''),s=m.index,e=s+w.length,f=fold(w);
      if(f.length<2||!/^[A-Za-z']+$/.test(f)||/[A-Z]/.test(f.slice(1))||off.some(k=>s<k.e&&k.s<e))continue;
      if(f.length<4&&(text[e]==='-'||text[s-1]==='-'))continue;   // re-do, T-shirt
      if(w!==f&&!known(w))continue;   // accents it doesn't know: probably another language
      if(!known(w))out.push({s,e,w})}
    return out}

  /* ---- suggestions ---- */
  const VOWEL=/[aeiouy]/;
  // how far apart two words are: swapped neighbours, mixed-up vowels, doubled letters and a missing ' count as smaller slips
  function gap(a,b,max){const n=a.length,m=b.length;let p2=null,p1=Array.from({length:m+1},(_,j)=>j);
    for(let j=1;j<=m;j++)p1[j]=p1[j-1]+step(b,j-1);
    for(let i=1;i<=n;i++){const r=[p1[0]+step(a,i-1)];let low=r[0];
      for(let j=1;j<=m;j++){const x=a[i-1],y=b[j-1];
        let v=x===y?p1[j-1]:p1[j-1]+(VOWEL.test(x)&&VOWEL.test(y)?.8:1);
        v=Math.min(v,p1[j]+step(a,i-1),r[j-1]+step(b,j-1));
        if(p2&&x===b[j-2]&&a[i-2]===y&&x!==y)v=Math.min(v,p2[j-2]+.7);
        r.push(v);if(v<low)low=v}
      if(low>max)return 9;p2=p1;p1=r}
    return p1[m]}
  const step=(w,i)=>w[i]==="'"?.3:w[i]===w[i-1]?.6:1;
  const bits=n=>{let c=0;while(n){n&=n-1;c++}return c};
  function suggest(word){if(!levels)return[];const f=fold(word).replace(/'s$/,''),tail=fold(word).slice(f.length),w=f.toLowerCase(),cap=/^[A-Z]/.test(f),max=w.length<4?1:2,found=[];
    if(!masks)masks=new Map([...levels].filter(x=>typeof x[1]==='number').map(([k])=>[k,mask(k)]));
    const mw=mask(w);
    for(const[k,mk]of masks){if(Math.abs(k.length-w.length)>max||bits(mk^mw)>max*2)continue;const l=k.toLowerCase(),d=gap(w,l,max);
      if(d<=max)found.push([k,d+levels.get(k)*.13+(l[0]===w[0]?0:.5)+(k!==l&&!cap?.3:0)])}
    for(let i=1;i<w.length;i++){const a=w.slice(0,i),b=w.slice(i),ok=x=>x.length>1?levels.get(x)<=1:x==='a'||x==='i';   // alot → a lot
      if(ok(a)&&ok(b))found.push([(a==='i'?'I':a)+' '+b,1+(levels.get(a)||0)*.13+levels.get(b)*.13+(Math.min(a.length,b.length)>1||a==='a'?0:.5)])}
    for(const x of Object.keys(S.words||{})){const d=gap(w,fold(x).toLowerCase(),max);if(d<=max)found.push([x,d])}
    const out=[];for(const[k]of found.sort((a,b)=>a[1]-b[1])){const s=(cap?k[0].toUpperCase()+k.slice(1):k)+(/ /.test(k)?'':tail);if(!out.includes(s))out.push(s);if(out.length===4)break}
    return out}

  /* ---- the red lines: a see-through copy of the text lies over the box ---- */
  const boxes=new Set();
  const LOOK=['fontFamily','fontSize','fontWeight','fontStyle','fontVariant','letterSpacing','wordSpacing','textAlign','textTransform','tabSize','overflowWrap','wordBreak',
    'paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth'];
  function on(el,skip){if(el._sp||!enabled())return;el.spellcheck=false;load();
    if(!el.parentElement.matches('.cmp-nw')){const w=document.createElement('span');w.className='sp-w';el.replaceWith(w);w.appendChild(el)}
    const layer=document.createElement('span');layer.className='sp-l';layer.setAttribute('aria-hidden','true');el.after(layer);
    const sp=el._sp={el,layer,skip,typing:false,bad:[],html:''},still=()=>{if(sp.typing){sp.typing=false;draw(el)}};boxes.add(sp);
    el.addEventListener('input',()=>{sp.typing=true;draw(el)});
    el.addEventListener('blur',still);el.addEventListener('pointerdown',still);
    el.addEventListener('scroll',()=>follow(sp));
    el.addEventListener('click',e=>{if(el.selectionStart!==el.selectionEnd)return;
      const i=[...layer.querySelectorAll('u')].findIndex(u=>[...u.getClientRects()].some(r=>e.clientX>=r.left-2&&e.clientX<=r.right+2&&e.clientY>=r.top-4&&e.clientY<=r.bottom+6));if(i>=0)open(sp,i)});
    el.addEventListener('keydown',e=>{if(/^(Arrow|Home|End|Page)/.test(e.key))still();
      if(e.key==='F7'){e.preventDefault();sp.typing=false;draw(el);const at=el.selectionEnd,i=sp.bad.findIndex(b=>b.e>at);if(sp.bad.length)open(sp,i<0?0:i,true);else toast('No spelling mistakes')}});
    if(window.ResizeObserver){sp.ro=new ResizeObserver(()=>fit(sp));sp.ro.observe(el)}
    draw(el)}
  function fit(sp){const{el,layer}=sp;if(!sp.html||!el.isConnected)return;const c=getComputedStyle(el),one=el.tagName==='INPUT';
    for(const k of LOOK)layer.style[k]=c[k];
    const n=k=>parseFloat(c[k])||0;
    layer.style.lineHeight=one?el.offsetHeight-n('borderTopWidth')-n('borderBottomWidth')-n('paddingTop')-n('paddingBottom')+'px':c.lineHeight;layer.style.whiteSpace=one?'pre':'pre-wrap';
    Object.assign(layer.style,{left:el.offsetLeft+'px',top:el.offsetTop+'px',width:el.offsetWidth+'px',height:el.offsetHeight+(one?0:5)+'px'});follow(sp)}
  const follow=({el,layer})=>{if(el.tagName==='INPUT')layer.style.textIndent=-el.scrollLeft+'px';else layer.scrollTop=el.scrollTop};
  function draw(el){const sp=el._sp;if(!sp)return;const t=el.value,at=document.activeElement===el&&sp.typing?el.selectionEnd:-1;
    sp.bad=enabled()?wrong(t,sp.skip?sp.skip():[]).filter(b=>!(at>=b.s&&at<=b.e)):[];   // not the word still being typed
    let h='',i=0;for(const b of sp.bad){h+=esc(t.slice(i,b.s))+`<u>${esc(t.slice(b.s,b.e))}</u>`;i=b.e}
    if(h)h+=esc(t.slice(i))+'\u200b';
    if(h!==sp.html){sp.html=h;sp.layer.innerHTML=h}
    fit(sp)}
  function drawAll(){for(const sp of boxes){if(sp.el.isConnected)draw(sp.el);else if(sp.seen){if(sp.ro)sp.ro.disconnect();boxes.delete(sp)}sp.seen=true}}
  const scan=root=>root.querySelectorAll('[data-sp]').forEach(el=>on(el));

  /* ---- the menu on a marked word ---- */
  function open(sp,i,keys){const b=sp.bad[i],u=sp.layer.querySelectorAll('u')[i];if(!b||!u)return;const l=suggest(b.w);
    popover(u,`${l.map((w,n)=>`<button type="button" class="mi sp-fix" data-fix="${n}">${esc(w)}</button>`).join('')||'<div class="sp-none">No spelling found for this word.</div>'}
      <button type="button" class="mi sp-add" data-add>${PXG_PLUS}<span>Add “${esc(b.w)}” to my words</span></button>`,(el,close)=>{
      el.addEventListener('pointerdown',e=>e.preventDefault());   // the box keeps the focus, so the phone's keyboard stays
      el.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowUp:-1}[e.key],a=[...el.querySelectorAll('button')];if(d){e.preventDefault();a[(a.indexOf(document.activeElement)+d+a.length)%a.length].focus()}});
      el.addEventListener('click',e=>{const f=e.target.closest('[data-fix]'),add=e.target.closest('[data-add]');if(!f&&!add)return;close();
        if(f)put(sp,b,l[+f.dataset.fix]);else{S.words={...S.words,[b.w]:1};save();drawAll();sp.el.focus()}});
      if(keys)el.querySelector('button').focus()},{cls:'menu sp',label:`Spelling of ${b.w}`,onClose:()=>{if(keys&&sp.el.isConnected)sp.el.focus()}})}
  function put(sp,b,w){const el=sp.el;if(el.value.slice(b.s,b.e)!==b.w)return;el.focus();el.setSelectionRange(b.s,b.e);
    // insertText keeps Ctrl+Z working; where a browser won't do it, put it in by hand
    if(!document.execCommand('insertText',false,w)){el.setRangeText(w,b.s,b.e,'end');el.dispatchEvent(new Event('input',{bubbles:true}))}
    sp.typing=false;draw(el)}

  return{on,scan,draw,drawAll,wrong,suggest,load,enabled}})();
