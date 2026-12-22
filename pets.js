/* XP Life pets: Honkai: Star Rail cat cakes (Ruan Mei's creations) and chimeras (Amphoreus), the owner's
   favourites, for personal use. Their pictures are the game's own art made into clean 32×32 pixel art with the eyes
   taken out (pets-art.js, made by tools/pets-art.py); this file decodes them and draws every eye itself (open, shut,
   smiling and the other moods, like the game's stickers), the growth stages, the jelly jiggle, the mystery egg and
   the resting stone. hsrDraw() returns an N×N array of colours (null = clear), like petDraw() does for the older
   32×32 pets. Loaded before the main script; everything here runs on demand. */
const HSR_N=32;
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

/* the picture as an N×N array of colours, decoded once (it has no eyes: hsrFace draws them) */
const hsrSprites={};
function hsrSprite(sp){if(hsrSprites[sp])return hsrSprites[sp];
  const A=HSR_ART[sp],N=HSR_N,AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz:;!?#%&*+-<=>@^_~',pal=[null],g=[];
  for(let i=0;i<A.p.length;i+=6)pal.push('#'+A.p.slice(i,i+6));
  for(const [,ch,n] of A.d.matchAll(/(\D)(\d*)/g)){const v=pal[AL.indexOf(ch)];for(let i=+(n||1);i--;)g.push(v)}
  g.top=Math.floor(g.findIndex(Boolean)/N);let l=N,r=0;g.forEach((c,i)=>{if(c){l=Math.min(l,i%N);r=Math.max(r,i%N)}});g.halfW=Math.max(N/2-l,r+1-N/2);
  return hsrSprites[sp]=g}

/* ---------------- drawing ---------------- */
function hsrDraw(sp,stage,form,mood,crack,f){
  const N=HSR_N,D=HSR[sp],k=N/64;let g=new Array(N*N).fill(null);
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
  const h=N/2,s=[0,.6,.73,.87,1][stage],sx=s*Math.min(1+.05*q-.03*t,(h-1)/pic.halfW),sy=s*Math.min(1-.07*q+.04*t,N/(N-pic.top));
  if(sx!==1||sy!==1){const src=g,n=Math.ceil(1/Math.min(sx,sy)),o=new Array(N*N).fill(null);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c={};let any=0,all=0;
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=Math.floor(h+(x+(i+.5)/n-h)/sx),v=Math.floor(N-(N-(y+(j+.5)/n))/sy);all++;
        const v2=u>=0&&v>=0&&u<N&&v<N?src[v*N+u]:null;if(v2){any++;c[v2]=(c[v2]||0)+1}}
      if(any*2>=all){let b=null;for(const v in c)if(!b||c[v]>c[b])b=v;o[y*N+x]=b}}
    g=o}
  if(sway){let top=g.findIndex(Boolean);top=top<0?0:Math.floor(top/N);const mid=top+(N-top)*.55,o=new Array(N*N).fill(null);
    for(let y=0;y<N;y++){const d=Math.round(sway*2*k*Math.max(0,(mid-y)/(mid-top)));for(let x=0;x<N;x++){const u=x-d;o[y*N+x]=u>=0&&u<N?g[y*N+u]:null}}
    g=o}
  if(form==='bright')for(const [x,y,v] of [[56,5,'#ffd25a'],[55,6,'#ffd25a'],[57,6,'#ffd25a'],[56,7,'#ffd25a'],[56,6,'#ffffff'],[7,14,'#ffd25a'],[59,22,'#fff4c2'],[6,30,'#fff4c2']]){
    const X=Math.round(x*k),Y=Math.round(y*k);if(!g[Y*N+X])g[Y*N+X]=v}
  return g}

/* the eyes, drawn here for every mood so open and closed eyes match (A.e: [x, y, half width, half height, iris colour];
   A.s: round, star, sparkle or ring), and the mouth (A.m) for open-mouthed moods */
function hsrFace(g,A,mood,f){const N=HSR_N,k=N/64,put=(x,y,c)=>{x=Math.floor(x);y=Math.floor(y);if(x>=0&&y>=0&&x<N&&y<N&&c)g[y*N+x]=c};
  const m=f==='b'&&['normal','focus','sad','hungry','angry'].includes(mood)?'blink':mood,mx=A.m[0],my=A.m[1],st=A.s||'round';
  // the fur round an eye: the most common colour in a ring just outside it, below the eye (above may be a hood or hair)
  const furAt=(cx,cy,rx,ry)=>{const n={};for(let y=Math.floor(cy);y<=cy+ry+4;y++)for(let x=Math.floor(cx-rx-4);x<=cx+rx+4;x++){
      const a=(x+.5-cx)/(rx+1.5),b=(y+.5-cy)/(ry+1.5),r=a*a+b*b,c=x>=0&&y>=0&&x<N&&y<N?g[y*N+x]:null;if(c&&r>1&&r<2)n[c]=(n[c]||0)+1}
    let b=null;for(const c in n)if(!b||n[c]>n[b])b=c;return b||'#ffffff'};
  A.e.forEach(e=>{if(!e)return;const [cx,cy,rx,ry,ic]=e,iris='#'+ic,fur=furAt(cx,cy,rx,ry),dark=hsrLum(fur)<.35,inner=cx<mx?1:-1;
    const line=dark?'#f3ecf7':hsrMix(st==='ring'?'#2a2030':iris,'#1b1022',.78),T=rx>=4?2:1,small=rx<3.2;   // small: a 32-pixel pet's eye   // the eye's dark line (light on dark fur)
    const ell=(fn)=>{for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const a=(x+.5-cx)/rx,b=(y+.5-cy)/ry;if(a*a+b*b<=1)fn(x,y,a,b)}};
    // a curve as wide as the eye, T pixels thick: dir 1 bows down (‿, shut), -1 bows up (^, smiling)
    const curve=(base,dir,amp)=>{for(let x=Math.floor(cx-rx+.5);x<=cx+rx-.5;x++){const t=(x+.5-cx)/rx,y=base+dir*(1-t*t)*amp;for(let j=0;j<T;j++)put(x,y+j,line)}};
    const open=()=>small?ell((x,y,a,b)=>put(x,y,st==='ring'?(a*a+b*b>.55?iris:'#17121c'):b>.15?iris:hsrMix(iris,'#1b1022',.62))):ell((x,y,a,b)=>{const r=a*a+b*b;let c;
      if(r>.72||b<-.62&&r>.42)c=line;   // rim, thicker along the top lid
      else if(st==='ring')c=r>.4?iris:'#17121c';
      else{c=b<-.25?hsrMix(iris,'#1b1022',.4):b>.35?hsrMix(iris,'#ffffff',.32):iris;
        if(st!=='star'&&(a/.46)**2+((b-.08)/.52)**2<=1)c=hsrMix(iris,'#1b1022',.72)}
      put(x,y,c)});
    const shine=()=>{if(small){put(cx-rx*.35,cy-ry*.35,'#ffffff');return}const hx=cx-rx*.36,hy=cy-ry*.36,hr=Math.max(1,rx*.3),hv=Math.max(1,ry*.24);
      for(let y=Math.floor(hy-hv);y<=hy+hv;y++)for(let x=Math.floor(hx-hr);x<=hx+hr;x++){const a=(x+.5-hx)/hr,b=(y+.5-hy)/hv;if(a*a+b*b<=1.1)put(x,y,'#ffffff')}
      put(cx+rx*.38,cy+ry*.36,'#ffffff');if(rx>=5)put(cx+rx*.38+1,cy+ry*.36,'#ffffff')};
    const star=()=>{if(small){put(cx,cy+.3,'#ffe07a');return}const R=Math.min(rx,ry)*.62,r2=R*.45,pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?r2:R;pts.push([cx+Math.cos(a)*r,cy+.5+Math.sin(a)*r])}
      ell((x,y)=>{const px=x+.5,py=y+.5;let ins=false;for(let i=0,j=9;i<10;j=i++){const [xi,yi]=pts[i],[xj,yj]=pts[j];if(yi>py!==yj>py&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)ins=!ins}if(ins)put(x,y,'#ffe07a')})};
    const sparkle=()=>{if(small){put(cx,cy+.3,'#ffffff');return}const R=Math.min(rx,ry)*.62,y0=cy+.4;   // a four-point sparkle: wide in the middle, thin at the tips
      ell((x,y)=>{const dx=Math.abs(x+.5-cx)/R,dy=Math.abs(y+.5-y0)/R;if(Math.sqrt(dx)+Math.sqrt(dy)<=1.02)put(x,y,'#ffffff')})};
    const tear=()=>{const tx=cx-inner*rx*.6,ty=cy+ry+1;for(let j=0;j<Math.round(3*k);j++){put(tx,ty+j,'#7fd4ff');if(j>0)put(tx+1,ty+j,'#7fd4ff')}put(tx,ty,'#d6f4ff')};
    const brow=down=>{const y0=cy-ry-1.5*k,w=rx*1.3;for(let i=0;i<=w;i++){const x=cx-inner*rx*.7+inner*i,y=y0+(down?1:-1)*(i/w*2.2*k-1.1*k);for(let j=0;j<T;j++)put(x,y+j,line)}};
    switch(m){
      case 'blink':case 'sleep':curve(cy+ry*.05,1,Math.min(2.5*k,ry*.4));break;   // shut: a curve bowing down, like the game's stickers
      case 'happy':case 'eat':curve(cy+ry*.35,-1,Math.min(3*k,ry*.55));break;   // smiling: ^
      case 'focus':open();if(st==='star')star();if(st==='sparkle')sparkle();shine();
        ell((x,y,a,b)=>{if(b<(small?.05:-.1))put(x,y,fur)});for(let x=Math.floor(cx-rx);x<=cx+rx;x++)for(let j=0;j<T;j++)put(x,cy-ry*.1+j,line);break;   // half shut, steady
      case 'sick':for(let i=0;i<22;i++){const a=i*.8,r=i/22*Math.min(rx,ry);put(cx+Math.cos(a)*r,cy+Math.sin(a)*r,line)}break;   // dizzy swirls
      default:open();if(st==='star')star();if(st==='sparkle')sparkle();shine();
        if(m==='sad'){brow(false);tear()}
        if(m==='angry')brow(true)}});
  // mouth: open for eating, happy and hungry
  if((mood==='eat'&&f==='o'||m==='happy'||m==='hungry')&&N<48){put(mx-1,my,'#2a1a2e');put(mx,my,'#2a1a2e');put(mx+1,my,'#2a1a2e');put(mx,my+1,'#ff6f91');
    if(m==='hungry'&&f==='q')put(mx+2,my+1,'#bfe9ff')}
  else if(mood==='eat'&&f==='o'||m==='happy'||m==='hungry'){const ink='#2a1a2e',pink='#ff6f91';
    for(let x=-2;x<=2;x++){put(mx+x,my,ink);put(mx+x,my+1,pink);put(mx+x,my+2,pink);put(mx+x,my+3,ink)}for(let y=1;y<=2;y++){put(mx-3,my+y,ink);put(mx+3,my+y,ink)}put(mx,my+2,'#ff9bb4');
    if(m==='hungry'&&f==='q'){put(mx+3,my+4,'#bfe9ff');put(mx+3,my+5,'#bfe9ff')}}
  if(m==='sick'){for(let i=0;i<Math.round(10*k/1.5);i++){const c=i<3?'#ff4d5e':i>=Math.round(10*k/1.5)-1?'#b9b4c8':'#ffffff';put(mx+1+i,my+1-Math.floor(i/3),c);put(mx+1+i,my+2-Math.floor(i/3),c)}   // a thermometer
    const e=A.e[1]||A.e[0];for(let j=0;j<Math.max(2,Math.round(4*k/1.5));j++)put(e[0]+e[2]+1,e[1]-e[3]+j,j?'#7fd4ff':'#d6f4ff')}
  if(m==='angry'){const e=A.e[1]||A.e[0],ax=Math.min(N-(N<48?6:8),Math.round(e[0]+e[2]+(N<48?1:2))),ay=Math.max(0,Math.round(e[1]-e[3]-(N<48?6:11))),c=f==='q'?'#ff7a86':'#ff3f55';
    (N<48?['.X.X.','XX.XX','.....','XX.XX','.X.X.']:['.XX.XX.','XXX.XXX','XX...XX','.......','XX...XX','XXX.XXX','.XX.XX.']).forEach((r,yy)=>[...r].forEach((ch,xx)=>{if(ch==='X')put(ax+xx,ay+yy,c)}))}}

/* the mystery egg: pastel bands, stars and a question mark; cracks open as you focus (designed at 64, drawn at N) */
function hsrEgg(g,put,get,outline,crack){const N=HSR_N,k=N/64,cx=32*k,cy=35*k,rx=17*k,ry=22*k;
  const bands=['#fff4fb','#ffd9ef','#e6dcff','#d6f2ff','#dff8ea','#fff2cc'];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=(x+.5-cx)/rx,b=(y+.5-cy)/ry,r=a*a+b*b;if(r>1)continue;
    const l=-.5*a-.85*b;let c=bands[Math.max(0,Math.min(bands.length-1,Math.floor((y/k-13)/7.4)))];
    if(l<-.4)c=hsrMix(c,'#9a8ac8',.28);if(l<-.75)c=hsrMix(c,'#7a6aa8',.36);if(l>.55&&r<.6)c=hsrMix(c,'#ffffff',.6);g[y*N+x]=c}
  for(const [x,y] of [[22,22],[43,27],[25,44],[41,46],[33,53]])HSR_SPR.spark.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.'&&get(x*k+i-2,y*k+j-2))put(x*k+i-2,y*k+j-2,'#ffe08a')}));
  const b=Math.round(2*k);HSR_SPR.ques.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.')for(let a=0;a<b;a++)for(let c=0;c<b;c++)put(Math.round(27*k)+i*b+a,Math.round(26*k)+j*b+c,'#7a5ab8')}));   // a big "?"
  for(const [x,y] of [[24,18],[23,20],[25,17]])put(x*k,y*k,'#ffffff');
  const zz=[];for(let x=16;x<=48;x+=2)zz.push([x*k,(36+((x/2)%2?2:-1))*k]);
  zz.slice(0,Math.round(zz.length*Math.min(4,crack)/4)).forEach(([x,y],i,a)=>{const nx=a[i+1]?a[i+1][0]:x+2*k,ny=a[i+1]?a[i+1][1]:y;
    for(let t=0;t<=1;t+=.1){const px=x+(nx-x)*t,py=y+(ny-y)*t;if(get(px,py)){put(px,py,HSR_INK);put(px,py+1,HSR_INK)}}});
  if(crack>=3)for(const x of [22,30,38])if(get(x*k,37*k+1)&&get(x*k,37*k+1)!==HSR_INK)put(x*k,37*k+1,'#fff6c2');
  return outline('#4a3a6a',[HSR_INK])}

/* a resting stone with flowers in the critter's colours (designed at 64, drawn at N) */
function hsrGrave(g,put,outline,D){const N=HSR_N,k=N/64,S=['#d6d0e2','#b3acc6','#8a83a0','#625b78'],c=D?D.c:'#ffb3c4';
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/k,v=(y+.5)/k;if(v<12||v>=54||u<18||u>=46)continue;const dx=(u-32)/14,dy=(v-26)/14;if(v<26&&dx*dx+dy*dy>1)continue;
    const l=-.5*(u-32)/14-.86*(v-26)/24;g[y*N+x]=l>.55?S[0]:l>-.15?S[1]:l>-.6?S[2]:S[3]}
  const R=(u0,v0,u1,v1,col)=>{for(let y=Math.floor(v0*k);y<Math.floor(v1*k);y++)for(let x=Math.floor(u0*k);x<Math.floor(u1*k);x++)put(x,y,col)};
  R(31,22,33,42,S[3]);R(26,28,38,30,S[3]);R(10,54,54,55,'#4f7f44');R(10,55,54,57,'#3d6535');
  for(const [x,y] of [[14,52],[16,51],[48,52],[50,50],[20,52],[44,53]])R(x,y-1,x+1,y+1,'#5f9b52');
  for(const [x,y] of [[14,50],[50,48],[20,50],[44,51]])for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])R(x+a,y+b,x+a+1,y+b+1,(a||b)?c:'#fff4c2');
  return outline('#3a3250',['#4f7f44','#3d6535','#5f9b52'])}
