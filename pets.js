/* XP Life pets: Honkai: Star Rail cat cakes, the owner's favourites, for personal use. The pictures are the owner's own
   pixel art (pets-art.js, made by tools/pets-art.py): four frames per cake, eyes open, half shut, closed and happy, which the
   stylesheet plays as a blink and picks from for each mood (.cake in styles.css). This file has the names, and draws the
   mystery egg and the resting stone. Loaded before the main script; everything here runs on demand. */
const HSR_N=32;   // the egg and the stone are 32×32
const hsrMix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const HSR_INK='#24182f';
const HSR_SPR={
  spark:['..w..','.www.','wwwww','.www.','..w..'],
  ques:['.www.','w...w','...w.','..w..','.....','..w..']};
// Every critter there has been, for the album's old entries. One is a pet you can hatch once it has a picture in HSR_ART.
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
const HSR_KEYS=Object.keys(HSR).filter(k=>HSR_ART[k]);

/* the two still pictures as an N×N array of colours (null = clear): 'egg' (cracked 0-4) or 'dead' (a stone, c: its flowers) */
function hsrStill(kind,crack,c){
  const N=HSR_N,g=new Array(N*N).fill(null),inb=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
  const put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(inb(x,y)&&c)g[y*N+x]=c},get=(x,y)=>inb(x,y)?g[y*N+x]:null;
  const outline=(c,skip=[])=>{const o=g.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(g[y*N+x])continue;
    if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const v=get(x+a,y+b);return v&&!skip.includes(v)}))o[y*N+x]=c}return o};
  return kind==='dead'?hsrGrave(g,put,outline,c||'#ffb3c4'):hsrEgg(g,put,get,outline,crack)}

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
function hsrGrave(g,put,outline,c){const N=HSR_N,k=N/64,S=['#d6d0e2','#b3acc6','#8a83a0','#625b78'];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/k,v=(y+.5)/k;if(v<12||v>=54||u<18||u>=46)continue;const dx=(u-32)/14,dy=(v-26)/14;if(v<26&&dx*dx+dy*dy>1)continue;
    const l=-.5*(u-32)/14-.86*(v-26)/24;g[y*N+x]=l>.55?S[0]:l>-.15?S[1]:l>-.6?S[2]:S[3]}
  const R=(u0,v0,u1,v1,col)=>{for(let y=Math.floor(v0*k);y<Math.floor(v1*k);y++)for(let x=Math.floor(u0*k);x<Math.floor(u1*k);x++)put(x,y,col)};
  R(31,22,33,42,S[3]);R(26,28,38,30,S[3]);R(10,54,54,55,'#4f7f44');R(10,55,54,57,'#3d6535');
  for(const [x,y] of [[14,52],[16,51],[48,52],[50,50],[20,52],[44,53]])R(x,y-1,x+1,y+1,'#5f9b52');
  for(const [x,y] of [[14,50],[50,48],[20,50],[44,51]])for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])R(x+a,y+b,x+a+1,y+b+1,(a||b)?c:'#fff4c2');
  return outline('#3a3250',['#4f7f44','#3d6535','#5f9b52'])}
