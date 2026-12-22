/* XP Life pets: Honkai: Star Rail cat cakes (Ruan Mei's creations) and chimeras (Amphoreus), the owner's
   favourites, for personal use. Their pictures are the game's own art turned into 64×64 pixel art (pets-art.js,
   made by tools/pets-art.py); this file decodes them and draws the moods over their eyes, the growth stages,
   the mystery egg and the resting stone. hsrDraw() returns a 64×64 array of colours (null = clear), like
   petDraw() does for the older 32×32 pets. Loaded before the main script; everything here runs on demand. */
const HSR_N=64;
const hsrMix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const hsrLum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return(.3*v[0]+.59*v[1]+.11*v[2])/255};
const HSR_INK='#24182f';
const HSR_SPR={
  spark:['..w..','.www.','wwwww','.www.','..w..'],
  ques:['.www.','w...w','...w.','..w..','.....','..w..']};
// t: cake or chim, who: the character it stands for, c: its main colour (cards, the resting stone's flowers)
const HSR={
  snowcap:{t:'cake',name:"Coconut Snow Cap",who:"Phainon",c:'#2f63c7'},
  dumpling:{t:'cake',name:"Rice Dumpling",who:"Dan Heng",c:'#2f7d72'},
  redbean:{t:'cake',name:"Red Bean Milk",who:"Hyacine",c:'#8f2f3b'},
  mochi:{t:'cake',name:"Diviner Mochi",who:"Fu Xuan",c:'#f19bcc'},
  trouble:{t:'cake',name:"Troublemaker",who:"Guinaifen",c:'#f06b2a'},
  wisteria:{t:'cake',name:"Wisteria Cake",who:"Herta",c:'#6a48c8'},
  dango:{t:'cake',name:"Flower-Viewing Dango",who:"Sparkle",c:'#d22a40'},
  dozing:{t:'cake',name:"Dozing Meow",who:"Jing Yuan",c:'#f6efdf'},
  latte:{t:'cake',name:"AstraLatte",who:"Himeko",c:'#7a4a32'},
  shader:{t:'cake',name:"Shader Cat",who:"Kafka",c:'#82308f'},
  trash:{t:'cake',name:"Trash Cake",who:"Trailblazer",c:'#6b7584'},
  sugar:{t:'cake',name:"Pure Sugar Child",who:"Clara",c:'#fdf3f3'},
  firefly:{t:'cake',name:"Fluffy Firefly",who:"Firefly",c:'#5cc8b8'},
  tiramisu:{t:'cake',name:"Mint Tiramisu",who:"Anaxa",c:'#27707a'},
  lucky:{t:'cake',name:"Lucky Snack",who:"Qingque",c:'#2f8058'},
  sesame:{t:'cake',name:"Sesame Cake",who:"Blade",c:'#1f2c45'},
  lambda:{t:'cake',name:"Lambda's Friend",who:"Ruan Mei",c:'#3a8ea2'},
  icecake:{t:'cake',name:"Ice Cake",who:"March 7th",c:'#7fb1f2'},
  honey:{t:'cake',name:"Honey Dice",who:"Aventurine",c:'#5a2c22'},
  gravi:{t:'cake',name:"GraviCrisp",who:"Welt / Yang",c:'#3a2d29'},
  peamousse:{t:'cake',name:"Butterfly Pea Mousse",who:"Castorice",c:'#c9a2e6'},
  peach:{t:'cake',name:"White Peach Pudding",who:"Cyrene",c:'#f2aad3'},
  sundae:{t:'cake',name:"Sundae Angelica",who:"Sunday",c:'#3a64c8'},
  jade:{t:'cake',name:"White Jade Green Dumpling",who:"Yaoguang",c:'#5fc8a8'},
  gamer:{t:'cake',name:"Gateau Gamer",who:"Silver Wolf",c:'#25254a'},
  blueberry:{t:'cake',name:"Blueberry Jar",who:"Dr. Ratio",c:'#2f4fa8'},
  charmony:{t:'cake',name:"Charmony Kitty",who:"Robin",c:'#93a3ec'},
  akivimeow:{t:'cake',name:"Akivimeow",who:"Akivili",c:'#5a3e2c'},
  catthief:{t:'chim',name:"Master Cat-Thief",who:"Cipher",c:'#22202a'},
  figstew:{t:'chim',name:"Fig Stew",who:"Mydei",c:'#ff7a3a'},
  krenabis:{t:'chim',name:"Krenabis",who:"Hyacine",c:'#ffc6d8'},
  gummy:{t:'chim',name:"Gummy Roll",who:"Evernight",c:'#2a2430'},
  butterfly:{t:'chim',name:"Butterfly Cake",who:"Castorice",c:'#cbb8f2'},
  oatmeal:{t:'chim',name:"Oatmeal",who:"Aglaea",c:'#f6e2a8'},
  cyrup:{t:'chim',name:"Cyrup",who:"Cyrene",c:'#ffc8e6'},
  dux:{t:'chim',name:"Dux Beast",who:"Cerydra",c:'#3a8ae0'},
  gurgle:{t:'chim',name:"Gurgling Fish",who:"Hysilens",c:'#4a3aa8'},
  vigethos:{t:'chim',name:"Vigethos",who:"Phainon",c:'#eceaf2'},
  apple:{t:'chim',name:"Candied Apple",who:"Tribbie",c:'#e2303a'},
  nanus:{t:'chim',name:"Nanus",who:"Anaxa",c:'#a8d8c8'},
  toasty:{t:'chim',name:"Toasty Dragon",who:"Dan Heng · Permansor Terrae",c:'#2a2832'},
  lostmera:{t:'chim',name:"Lostmera",who:"Acheron",c:'#4a3a6a'},
  kafkanon:{t:'chim',name:"Kafkanon",who:"Kafka",c:'#8a2a4a'},
  sugarcam:{t:'chim',name:"Sugarcrystal Camera",who:"March 7th",c:'#ffc2d6'},
  sesamepaste:{t:'chim',name:"Sesame Paste",who:"Mortenax Blade",c:'#232a3a'}};
const HSR_KEYS=Object.keys(HSR);
/* animation frames for each mood, like the game's jelly jiggle: n rest, q squash, t stretch, l/r head sway, b blink, o mouth open */
const HSR_FRAMES={normal:'nqtnlnrnqtnb',focus:'nnnqnnnb',sad:'nnnnqqqq',sick:'nqnq',hungry:'nnqq',angry:'qtqt',happy:'qtqt',eat:'on',sleep:'nnnqqq',egg:'n',dead:'n'};

/* the picture as a 64×64 array of colours, decoded once */
const hsrSprites={};
function hsrSprite(sp){if(hsrSprites[sp])return hsrSprites[sp];
  const A=HSR_ART[sp],AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz:;!?#%&*+-<=>@^_~',pal=[null],g=[];
  for(let i=0;i<A.p.length;i+=6)pal.push('#'+A.p.slice(i,i+6));
  for(const [,ch,n] of A.d.matchAll(/(\D)(\d*)/g)){const v=pal[AL.indexOf(ch)];for(let i=+(n||1);i--;)g.push(v)}
  g.top=Math.floor(g.findIndex(Boolean)/HSR_N);let l=HSR_N,r=0;g.forEach((c,i)=>{if(c){l=Math.min(l,i%HSR_N);r=Math.max(r,i%HSR_N)}});g.halfW=Math.max(32-l,r+1-32);
  return hsrSprites[sp]=g}

/* ---------------- drawing ---------------- */
function hsrDraw(sp,stage,form,mood,crack,f){
  const N=HSR_N,D=HSR[sp];let g=new Array(N*N).fill(null);
  const inb=(x,y)=>x>=0&&y>=0&&x<N&&y<N,put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(inb(x,y)&&c)g[y*N+x]=c},get=(x,y)=>inb(x,y)?g[y*N+x]:null;
  const outline=(c,skip=[])=>{const o=g.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(g[y*N+x])continue;
    if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const v=get(x+a,y+b);return v&&!skip.includes(v)}))o[y*N+x]=c}return o};
  if(mood==='dead')return hsrGrave(g,put,outline,D);
  if(stage===0)return hsrEgg(g,put,get,outline,crack);
  const pic=hsrSprite(sp);g=pic.slice();
  hsrFace(g,HSR_ART[sp],mood,f);
  const q=f==='q'?1:0,t=f==='t'?1:0,sway=f==='l'?-1:f==='r'?1:0;
  if(form==='scruffy'||mood==='sick'){const to=mood==='sick'?'#a6d36a':'#8d8676',t=mood==='sick'?.22:.32,memo={};
    for(let i=0;i<g.length;i++)if(g[i])g[i]=memo[g[i]]||(memo[g[i]]=hsrMix(g[i],to,t))}
  // growth stages scale it about the bottom centre (each new pixel takes the most common colour it covers);
  // 'q' squashes like jelly (wider, shorter), 't' stretches (narrower, taller, never past the top), 'l'/'r' sway the head
  const s=[0,.6,.73,.87,1][stage],sx=s*Math.min(1+.05*q-.03*t,32/pic.halfW),sy=s*Math.min(1-.07*q+.04*t,N/(N-pic.top));
  if(sx!==1||sy!==1){const src=g,k=Math.ceil(1/Math.min(sx,sy)),o=new Array(N*N).fill(null);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const n={};let any=0,all=0;
      for(let j=0;j<k;j++)for(let i=0;i<k;i++){const u=Math.floor(32+(x+(i+.5)/k-32)/sx),v=Math.floor(N-(N-(y+(j+.5)/k))/sy);all++;
        const c=u>=0&&v>=0&&u<N&&v<N?src[v*N+u]:null;if(c){any++;n[c]=(n[c]||0)+1}}
      if(any*2>=all){let b=null;for(const c in n)if(!b||n[c]>n[b])b=c;o[y*N+x]=b}}
    g=o}
  if(sway){let top=g.findIndex(Boolean);top=top<0?0:Math.floor(top/N);const mid=top+(N-top)*.55,o=new Array(N*N).fill(null);
    for(let y=0;y<N;y++){const d=Math.round(sway*2*Math.max(0,(mid-y)/(mid-top)));for(let x=0;x<N;x++){const u=x-d;o[y*N+x]=u>=0&&u<N?g[y*N+u]:null}}
    g=o}
  if(form==='bright')for(const [x,y,v] of [[56,5,'#ffd25a'],[55,6,'#ffd25a'],[57,6,'#ffd25a'],[56,7,'#ffd25a'],[56,6,'#ffffff'],[7,14,'#ffd25a'],[59,22,'#fff4c2'],[6,30,'#fff4c2']])if(!g[y*N+x])g[y*N+x]=v;
  return g}

/* moods drawn over the picture's eyes (A.e: [x, y, half width, half height]) and mouth (A.m) */
function hsrFace(g,A,mood,f){const N=HSR_N,put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<N&&y<N&&c)g[y*N+x]=c};
  const m=f==='b'&&['normal','focus','sad','hungry','angry'].includes(mood)?'blink':mood,mx=A.m[0],my=A.m[1];
  // the fur round an eye: the most common colour in a ring just outside it, below the eye (above may be a hood or hair)
  const furAt=(cx,cy,rx,ry)=>{const n={};for(let y=Math.floor(cy);y<=cy+ry+4;y++)for(let x=Math.floor(cx-rx-4);x<=cx+rx+4;x++){
      const a=(x+.5-cx-.5)/(rx+1.3),b=(y+.5-cy-.5)/(ry+1.2),r=a*a+b*b,c=x>=0&&y>=0&&x<N&&y<N?g[y*N+x]:null;if(c&&r>1.1&&r<2)n[c]=(n[c]||0)+1}
    let b=null;for(const c in n)if(!b||n[c]>n[b])b=c;return b||'#ffffff'};
  A.e.forEach((e,i)=>{if(!e)return;const [cx,cy,rx,ry]=e,fur=furAt(cx,cy,rx,ry),dark=hsrLum(fur)<.38,inner=cx<mx?1:-1;
    let rim=HSR_INK,rl=1;for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const c=g[y*N+x];if(c){const l=hsrLum(c);if(l<rl){rl=l;rim=c}}}
    const lid=dark?'#f1e9f8':hsrMix(rim,HSR_INK,.35),thick=rx>=4;
    const wipe=above=>{for(let y=Math.floor(cy-ry-2);y<=cy+ry+2;y++)for(let x=Math.floor(cx-rx-2);x<=cx+rx+2;x++){const a=(x-cx)/(rx+1.3),b=(y-cy)/(ry+1.2);
      if(a*a+b*b<=1&&(above===undefined||y<above))put(x,y,fur)}};
    const arc=(base,dir,amp)=>{let py=null;for(let x=Math.round(cx-rx+.5);x<=Math.round(cx+rx-.5);x++){const t=(x-cx)/rx,y=Math.round(base+dir*(1-t*t)*amp);
      put(x,y,lid);if(thick&&Math.abs(x-cx)<rx-1)put(x,y-dir,lid);if(py!==null)for(let yy=Math.min(py,y)+1;yy<Math.max(py,y);yy++)put(x,yy,lid);py=y}};
    const brow=down=>{const y0=cy-ry-2;for(let k=0;k<=Math.round(rx*1.2);k++){const x=cx-inner*rx*.6+inner*k,t=k/(rx*1.2);put(x,y0+(down?t*2:-t*2)+(down?-1:1),lid)}};
    switch(m){
      case 'blink':case 'sleep':wipe();arc(cy+ry*.2,1,Math.min(2,ry*.45));break;   // closed: ‿
      case 'happy':case 'eat':wipe();arc(cy+ry*.35,-1,Math.min(2.5,ry*.5));break;   // ^
      case 'focus':wipe(Math.round(cy-ry*.1));for(let x=Math.round(cx-rx);x<=Math.round(cx+rx);x++)put(x,cy-ry*.1,lid);break;   // half closed, steady
      case 'sick':wipe();for(let k=0;k<14;k++){const a=k*.9,r=k/14*Math.min(rx,ry);put(cx+Math.cos(a)*r,cy+Math.sin(a)*r,lid)}break;   // dizzy swirls
      case 'sad':brow(false);for(let k=0;k<3;k++)put(cx-inner*rx*.55,cy+ry+k,k?'#7fd4ff':'#bfe9ff');break;   // worried brows, a tear
      case 'angry':brow(true);break}});
  // mouth: open for eating, happy and hungry
  if(mood==='eat'&&f==='o'||m==='happy'||m==='hungry'){const pink='#ff6f91';
    for(let x=-1;x<=1;x++){put(mx+x,my,HSR_INK);put(mx+x,my+1,pink);put(mx+x,my+2,HSR_INK)}put(mx-2,my+1,HSR_INK);put(mx+2,my+1,HSR_INK);
    if(m==='hungry'&&f==='q')put(mx+2,my+3,'#bfe9ff')}
  if(m==='sick'){for(let k=0;k<7;k++)put(mx+1+k,my+1-Math.floor(k/2),k<2?'#ff4d5e':k===6?'#b9b4c8':'#ffffff');   // a thermometer
    const e=A.e[1]||A.e[0];put(e[0]+e[2]+2,e[1]-e[3],'#7fd4ff');put(e[0]+e[2]+2,e[1]-e[3]+1,'#7fd4ff');put(e[0]+e[2]+1,e[1]-e[3]+1,'#bfe9ff')}
  if(m==='angry'){const e=A.e[1]||A.e[0],ax=Math.min(N-6,Math.round(e[0]+e[2]+2)),ay=Math.max(0,Math.round(e[1]-e[3]-8)),c=f==='q'?'#ff7a86':'#ff3f55';
    ['.X.X.','XX.XX','.....','XX.XX','.X.X.'].forEach((r,yy)=>[...r].forEach((ch,xx)=>{if(ch==='X')put(ax+xx,ay+yy,c)}))}}

/* the mystery egg: pastel bands, stars and a question mark; cracks open as you focus */
function hsrEgg(g,put,get,outline,crack){const N=HSR_N,cx=32,cy=35,rx=17,ry=22;
  const bands=['#fff4fb','#ffd9ef','#e6dcff','#d6f2ff','#dff8ea','#fff2cc'];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=(x+.5-cx)/rx,b=(y+.5-cy)/ry,r=a*a+b*b;if(r>1)continue;
    const l=-.5*a-.85*b;let c=bands[Math.max(0,Math.min(bands.length-1,Math.floor((y-13)/7.4)))];
    if(l<-.4)c=hsrMix(c,'#9a8ac8',.28);if(l<-.75)c=hsrMix(c,'#7a6aa8',.36);if(l>.55&&r<.6)c=hsrMix(c,'#ffffff',.6);g[y*N+x]=c}
  for(const [x,y] of [[22,22],[43,27],[25,44],[41,46],[33,53]])HSR_SPR.spark.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.'&&get(x+i-2,y+j-2))put(x+i-2,y+j-2,'#ffe08a')}));
  HSR_SPR.ques.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.')for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])put(27+i*2+a,26+j*2+b,'#7a5ab8')}));   // a big "?" 
  put(24,18,'#ffffff');put(23,20,'#ffffff');put(25,17,'#ffffff');
  const zz=[];for(let x=16;x<=48;x+=2)zz.push([x,36+((x/2)%2?2:-1)]);
  zz.slice(0,Math.round(zz.length*Math.min(4,crack)/4)).forEach(([x,y],i,a)=>{if(get(x,y)){put(x,y,HSR_INK);put(x+1,y+(a[i+1]?Math.sign(a[i+1][1]-y):0),HSR_INK)}});
  if(crack>=3)for(const [x,y] of [[22,37],[30,37],[38,37]])if(get(x,y)&&get(x,y)!==HSR_INK)put(x,y,'#fff6c2');
  return outline('#4a3a6a',[HSR_INK])}

/* a resting stone with flowers in the critter's colours */
function hsrGrave(g,put,outline,D){const N=HSR_N,S=['#d6d0e2','#b3acc6','#8a83a0','#625b78'],c=D?D.c:'#ffb3c4';
  for(let y=12;y<54;y++)for(let x=18;x<46;x++){const dx=(x+.5-32)/14,dy=(y+.5-26)/14;if(y<26&&dx*dx+dy*dy>1)continue;const l=-.5*(x-32)/14-.86*(y-26)/24;g[y*N+x]=l>.55?S[0]:l>-.15?S[1]:l>-.6?S[2]:S[3]}
  for(let y=22;y<42;y++){put(31,y,S[3]);put(32,y,S[3])}for(let x=26;x<38;x++){put(x,28,S[3]);put(x,29,S[3])}
  for(let x=10;x<54;x++){put(x,54,'#4f7f44');put(x,55,'#3d6535');put(x,56,'#3d6535')}
  for(const [x,y] of [[14,52],[16,51],[48,52],[50,50],[20,52],[44,53]]){put(x,y,'#5f9b52');put(x,y-1,'#5f9b52')}
  for(const [x,y] of [[14,50],[50,48],[20,50],[44,51]])for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])put(x+a,y+b,(a||b)?c:'#fff4c2');
  return outline('#3a3250',['#4f7f44','#3d6535','#5f9b52'])}
