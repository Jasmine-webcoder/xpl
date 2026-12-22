/* XP Life pets: Honkai: Star Rail cat cakes (Ruan Mei's creations) and chimeras (Amphoreus), the owner's
   favourites, for personal use. Each is drawn here as 64×64 pixel art from a few colours and its signature
   details: one template for the cakes, one for the chimeras, a shared face for the moods, and a mystery egg.
   hsrDraw() returns a 64×64 array of colours (null = clear), like petDraw() does for the older 32×32 pets.
   Loaded before the main script; everything here runs on demand. */
const HSR_N=64;
const hsrMix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const hsrRamp=c=>[hsrMix(c,'#ffffff',.45),c,hsrMix(c,'#2a1d3f',.26),hsrMix(c,'#2a1d3f',.5)];   // light, base, shade, dark
const HSR_INK='#24182f';

/* little hand-drawn details, placed unscaled (pixel art doesn't scale); letters index the palette given with them */
const HSR_SPR={
  maple:['...r...','.r.r.r.','.rrrrr.','rrrrrrr','.rrrrr.','...d...','...d...'],
  snow:['...w...','.w.w.w.','..www..','wwwbwww','..www..','.w.w.w.','...w...'],
  star:['..y..','.yyy.','yyyyy','.yyy.','y...y'],
  spark:['..w..','.www.','wwwww','.www.','..w..'],
  flower:['..p.p..','.ppppp.','pppcppp','.pcccp.','pppcppp','.ppppp.','..p.p..'],
  sakura:['..p..','pp.pp','.pcp.','pp.pp','..p..'],
  bow:['rr.....rr','rrr...rrr','rrrrdrrrr','rrr...rrr','rr.....rr'],
  web:['w.....w','.w.w.w.','..www..','wwwwwww','..www..','.w.w.w.','w.....w'],
  shades:['kkkkk.kkkkk','khkkkkkhkkk','kkkkk.kkkkk','.kkk...kkk.'],
  glasses:['ggggg.ggggg','g...ggg...g','g...g.g...g','ggggg.ggggg'],
  gem:['..b..','.bbb.','bbwbb','.bbb.','..b..'],
  leaf:['...gg','.gggg','ggggd','gggd.','gd...'],
  wing:['.....ww','...wwww','.wwwwww','wwwwwwb','wwwwbb.','wbb....'],
  crown:['y...y...y','yy.yyy.yy','yyyyyyyyy','ybyyryyby','yyyyyyyyy'],
  dice:['wwwww','wkwww','wwkww','wwwkw','wwwww'],
  clip:['.ww.','wwww','wccw','wwww','.ww.'],
  lily:['r...r','.r.r.','rrrrr','.rrr.','..g..'],
  moon:['.yy.','yy..','yy..','.yy.'],
  pix:['bb','bb'],
  note:['.kk','.k.','kk.','kk.'],
  cam:['.kk....','kkkkkkk','kwkkkbk','kkkbbbk','kkkkbkk','kkkkkkk'],
  sun:['..y..','y.y.y','.yyy.','yyyyy','.yyy.','y.y.y','..y..'],
  train:['kk.kk.kk','yyyyyyyy'],
  ques:['.www.','w...w','...w.','..w..','.....','..w..']};

/* ---------------- the 45 critters ----------------
   Cat cakes (t:'cake'): top = frosting, band = the cake's side (band2 = a lower stripe), fur/fur2 = the cat,
   eye/es = eye colour and style (round, star, sparkle, sleepy), tail/tip, and deco = details [sprite, u, v, palette].
   Chimeras (t:'chim'): fur, fur2 (head top / ears / back), face (lower face), feet, ruff (the cloud collar and paws),
   ears, horn, wings, and extras. */
const HSR={
  /* ---- cat cakes ---- */
  snowcap:{t:'cake',name:'Coconut Snow Cap',who:'Phainon',top:'#f7f9ff',center:'#e8c25a',band:'#ffffff',band2:'#2f63c7',arch:1,fur:'#ffffff',eye:'#5fb8ff',es:'sparkle',tail:'#ffffff',tip:'#ffffff',
    deco:[['spark',22,26,{w:'#e8c25a'}],['spark',42,26,{w:'#e8c25a'}],['sun',53,52,{y:'#e8c25a'}]]},
  dumpling:{t:'cake',name:'Rice Dumpling',who:'Dan Heng',top:'#fbf7ee',center:'#3f9c8c',band:'#fbf7ee',band2:'#2f7d72',fur:'#2b2a33',fur2:'#ffffff',eye:'#45c3b0',es:'round',tail:'#2b2a33',tip:'#3f9c8c',
    deco:[['maple',13,22,{r:'#e0452f',d:'#8a2a1e'}],['star',44,29,{y:'#e8c25a'}]]},
  redbean:{t:'cake',name:'Red Bean Milk',who:'Hyacine',top:'#fffaf6',center:'#f3c2c8',band:'#8f2f3b',drip:'#fffaf6',fur:'#ffffff',eye:'#a8654a',es:'round',tail:'#9fdcf2',tip:'#ffffff',
    deco:[['bow',28,27,{r:'#ffffff',d:'#f3c2c8'}]]},
  mochi:{t:'cake',name:'Diviner Mochi',who:'Fu Xuan',top:'#f6b8dd',center:'#e8c25a',band:'#f19bcc',band2:'#c35c9e',fur:'#ffffff',fur2:'#f6c8e2',eye:'#d65aa8',es:'sparkle',tail:'#f19bcc',tip:'#ffffff',
    deco:[['gem',15,24,{b:'#e8c25a',w:'#fff6c8'}],['gem',46,24,{b:'#e8c25a',w:'#fff6c8'}]]},
  trouble:{t:'cake',name:'Troublemaker',who:'Guinaifen',top:'#ff8a3d',center:'#ffd166',band:'#f06b2a',band2:'#c84a18',fur:'#ffffff',fur2:'#f39a4a',pat:'tabby',eye:'#9a5a2a',es:'round',tail:'#f39a4a',tip:'#ffffff',
    deco:[['bow',28,13,{r:'#e2353a',d:'#8f1d22'}]]},
  wisteria:{t:'cake',name:'Wisteria Cake',who:'Herta',top:'#7d5ce0',center:'#c8b3ff',band:'#6a48c8',band2:'#4e329c',fur:'#ffffff',fur2:'#a7a3b4',pat:'tabby',eye:'#9a7cff',es:'round',tail:'#a7a3b4',tip:'#ffffff',
    deco:[['flower',14,23,{p:'#c8b3ff',c:'#f6e27a'}]]},
  dango:{t:'cake',name:'Flower-Viewing Dango',who:'Sparkle',top:'#e4364b',center:'#ffd1dc',band:'#d22a40',band2:'#2b1a24',fur:'#ffffff',fur2:'#ffd9e0',eye:'#e23b52',es:'sparkle',tail:'#2b1a24',tip:'#e4364b',
    deco:[['flower',12,22,{p:'#ffe1ea',c:'#ff8aa8'}],['sakura',44,26,{p:'#ffe1ea',c:'#ff8aa8'}]]},
  dozing:{t:'cake',name:'Dozing Meow',who:'Jing Yuan',top:'#fbf6ea',center:'#e8c25a',band:'#f6efdf',band2:'#c9a24a',fur:'#ffffff',eye:'#e8b04a',es:'sleepy',tail:'#ffffff',tip:'#c9a24a',
    deco:[['train',16,29,{k:'#c9a24a',y:'#e8c25a'}],['train',38,29,{k:'#c9a24a',y:'#e8c25a'}]]},
  latte:{t:'cake',name:'AstraLatte',who:'Himeko',top:'#e9cfa8',center:'#c0392b',band:'#7a4a32',band2:'#4a2a1d',fur:'#fff7ee',fur2:'#d9b38a',eye:'#e8a23a',es:'round',tail:'#d9b38a',tip:'#fff7ee',
    deco:[['star',15,24,{y:'#f2c14e'}],['star',44,24,{y:'#f2c14e'}],['train',27,29,{k:'#2a1810',y:'#f2c14e'}]]},
  shader:{t:'cake',name:'Shader Cat',who:'Kafka',top:'#9a3fa8',center:'#e6a3ff',band:'#82308f',band2:'#541b5e',fur:'#ffffff',fur2:'#8a5a4a',pat:'patch',eye:'#c25ad0',es:'round',tail:'#8a5a4a',tip:'#ffffff',
    deco:[['shades',27,10,{k:'#1c1420',h:'#7a5a8a'}],['web',45,22,{w:'#e9c8f2'}]]},
  trash:{t:'cake',name:'Trash Cake',who:'Trailblazer',top:'#7d8796',center:'#5b6573',band:'#6b7584',ribs:1,fur:'#1e1c24',eye:'#f0b23a',es:'round',tail:'#1e1c24',tip:'#1e1c24',deco:[]},
  sugar:{t:'cake',name:'Pure Sugar Child',who:'Clara',top:'#ffffff',center:'#ff9fb4',band:'#fdf3f3',drip:'#d8323f',band2:'#c32a37',fur:'#ffffff',eye:'#c8323f',es:'round',tail:'#ffffff',tip:'#ff9fb4',
    deco:[['bow',41,24,{r:'#ffb3c4',d:'#d8323f'}]]},
  firefly:{t:'cake',name:'Fluffy Firefly',who:'Firefly',top:'#7fe0cf',top2:'#d9f59a',center:'#f6ffb0',band:'#5cc8b8',band2:'#3a9e95',fur:'#ffffff',eye:'#a8f07a',es:'sparkle',tail:'#ffffff',tip:'#3a9e95',
    deco:[['leaf',46,12,{g:'#8fd16a',d:'#4f9a3a'}],['spark',15,25,{w:'#f6ffb0'}],['spark',40,28,{w:'#f6ffb0'}],['spark',28,22,{w:'#f6ffb0'}]]},
  tiramisu:{t:'cake',name:'Mint Tiramisu',who:'Anaxa',top:'#2f8f8a',center:'#e8c25a',band:'#27707a',band2:'#1b4d57',fur:'#9fd6bf',fur2:'#d8f2e6',eye:'#d9443a',es:'round',patch:1,tail:'#9fd6bf',tip:'#d8f2e6',
    deco:[['star',14,24,{y:'#e8c25a'}],['star',45,24,{y:'#e8c25a'}],['star',30,29,{y:'#e8c25a'}]]},
  lucky:{t:'cake',name:'Lucky Snack',who:'Qingque',top:'#3f9a6a',center:'#e8c25a',band:'#2f8058',band2:'#1d5a3c',fur:'#f4ead8',fur2:'#9a6a44',pat:'patch',eye:'#5fbf7a',es:'round',tail:'#9a6a44',tip:'#f4ead8',
    deco:[['gem',15,24,{b:'#e8c25a',w:'#fff6c8'}],['gem',45,24,{b:'#e8c25a',w:'#fff6c8'}]]},
  sesame:{t:'cake',name:'Sesame Cake',who:'Blade',top:'#25344f',center:'#c23a3a',band:'#1f2c45',band2:'#141c2e',fur:'#2c3247',fur2:'#e9e6ef',eye:'#e04848',es:'round',tail:'#2c3247',tip:'#e9e6ef',bandage:1,
    deco:[['lily',14,23,{r:'#c23a3a',g:'#2f6a4a'}],['train',37,29,{k:'#8a6a3a',y:'#c9a24a'}]]},
  lambda:{t:'cake',name:"Lambda's Friend",who:'Ruan Mei',top:'#4aa6b8',center:'#d8f4f6',band:'#3a8ea2',band2:'#25687a',fur:'#1f1d26',fur2:'#ffffff',pat:'mask',eye:'#3fcfc0',es:'round',tail:'#1f1d26',tip:'#ffffff',
    deco:[['clip',44,12,{w:'#ffffff',c:'#9fe3ea'}],['flower',13,23,{p:'#ffffff',c:'#9fe3ea'}]]},
  icecake:{t:'cake',name:'Ice Cake',who:'March 7th',top:'#9cc8ff',center:'#ffffff',band:'#7fb1f2',band2:'#5a8fd8',fur:'#ffd6e2',fur2:'#ffffff',eye:'#5aa8ff',es:'star',tail:'#ffd6e2',tip:'#ffffff',
    deco:[['snow',44,22,{w:'#ffffff',b:'#cfe6ff'}],['snow',14,25,{w:'#ffffff',b:'#cfe6ff'}]]},
  honey:{t:'cake',name:'Honey Dice',who:'Aventurine',top:'#8a3a2a',center:'#3aa0ff',rim:'#e8c25a',band:'#5a2c22',band2:'#3a1a14',gold:1,fur:'#4a3a32',fur2:'#ffffff',eye:'#ffd23a',es:'star',tail:'#4a3a32',tip:'#ffffff',
    deco:[]},
  gravi:{t:'cake',name:'GraviCrisp',who:'Welt / Yang',top:'#4a3a34',center:'#e8c25a',band:'#3a2d29',drip:'#f4efe8',band2:'#241b18',fur:'#8a6a52',fur2:'#e9dccd',eye:'#7a4a2a',es:'round',glasses:1,tail:'#8a6a52',tip:'#e9dccd',
    deco:[['star',44,26,{y:'#e8c25a'}]]},
  peamousse:{t:'cake',name:'Butterfly Pea Mousse',who:'Castorice',top:'#e7c7f2',center:'#b48ae0',band:'#c9a2e6',band2:'#9a6ac8',swirl:'#ffffff',fur:'#ffffff',eye:'#a678e0',es:'sparkle',tail:'#9a6ac8',tip:'#e7c7f2',
    deco:[['sakura',13,24,{p:'#ffc4dc',c:'#ffffff'}],['sakura',45,24,{p:'#ffc4dc',c:'#ffffff'}]]},
  peach:{t:'cake',name:'White Peach Pudding',who:'Cyrene',top:'#f9c6e2',center:'#ffffff',band:'#f2aad3',band2:'#d27fb2',swirl:'#ffffff',fur:'#ffffff',eye:'#c97ae0',es:'sparkle',tail:'#ffffff',tip:'#f2aad3',
    deco:[['flower',14,23,{p:'#ffffff',c:'#ffd6ec'}]]},
  sundae:{t:'cake',name:'Sundae Angelica',who:'Sunday',top:'#f5f8ff',center:'#e8c25a',band:'#ffffff',band2:'#3a64c8',split:1,fur:'#4a5a78',fur2:'#cfd8ea',eye:'#7fb8ff',es:'round',tail:'#4a5a78',tip:'#cfd8ea',wings:'#ffffff',
    deco:[['star',30,28,{y:'#e8c25a'}]]},
  jade:{t:'cake',name:'White Jade Green Dumpling',who:'Yaoguang',top:'#eef8f2',center:'#4fc3a0',band:'#ffffff',band2:'#5fc8a8',fur:'#ffffff',eye:'#a68aff',es:'sparkle',tail:'#ffffff',tip:'#5fc8a8',
    deco:[['leaf',45,12,{g:'#5fc8a8',d:'#2f8a70'}],['spark',14,25,{w:'#9fe6cf'}]]},
  gamer:{t:'cake',name:'Gateau Gamer',who:'Silver Wolf',top:'#2a2a4a',center:'#6a5aff',band:'#25254a',band2:'#16163a',pix:1,fur:'#ffffff',eye:'#5aa0ff',es:'round',tail:'#ffffff',tip:'#7a5aff',
    deco:[]},
  blueberry:{t:'cake',name:'Blueberry Jar',who:'Dr. Ratio',top:'#f6f8ff',center:'#e8c25a',band:'#ffffff',band2:'#2f4fa8',fur:'#2a2440',eye:'#f0c040',es:'round',tail:'#2a2440',tip:'#e8c25a',
    deco:[['leaf',44,12,{g:'#e8c25a',d:'#a8862a'}],['train',27,30,{k:'#e8c25a',y:'#c9a24a'}]]},
  charmony:{t:'cake',name:'Charmony Kitty',who:'Robin',top:'#a9b8f5',center:'#ffffff',band:'#93a3ec',band2:'#6f80d6',fur:'#ffffff',fur2:'#dfe6ff',eye:'#3fc6c8',es:'sparkle',tail:'#ffffff',tip:'#93a3ec',halo:'#fff6c8',wings:'#ffffff',
    deco:[['note',14,24,{k:'#ffffff'}],['note',47,25,{k:'#ffffff'}]]},
  akivimeow:{t:'cake',name:'Akivimeow',who:'Akivili',top:'#d9b77a',center:'#fff0c8',band:'#5a3e2c',band2:'#3a2619',fur:'#e9e6ee',fur2:'#a6a2b0',pat:'tabby',eye:'#e8b04a',es:'star',tail:'#a6a2b0',tip:'#e9e6ee',
    deco:[['train',14,29,{k:'#2a1a10',y:'#e8c25a'}],['train',37,29,{k:'#2a1a10',y:'#e8c25a'}],['star',29,23,{y:'#ffe08a'}]]},
  /* ---- chimeras ---- */
  catthief:{t:'chim',name:'Master Cat-Thief',who:'Cipher',fur:'#ffffff',fur2:'#22202a',face:'#ffffff',feet:'#22202a',ruff:'#ffffff',eye:'#6a7cff',ears:'cat',earIn:'#ff9fb4',horn:'cow',hornC:'#e9d2a0',mask:'cap',ex:['collar']},
  figstew:{t:'chim',name:'Fig Stew',who:'Mydei',fur:'#ff7a3a',fur2:'#e2562a',face:'#ffe2cc',feet:'#7a2a1e',ruff:'#7a2a1e',eye:'#d9302a',ears:'round',earIn:'#ffc4a8'},
  krenabis:{t:'chim',name:'Krenabis',who:'Hyacine',fur:'#ffc6d8',fur2:'#ffb0c8',face:'#ffe8ef',feet:'#ffb0c8',ruff:'#bfeee6',eye:'#3fc6b8',ears:'feather',earIn:'#ffffff',ex:['bow']},
  gummy:{t:'chim',name:'Gummy Roll',who:'Evernight',fur:'#2a2430',fur2:'#1c1820',face:'#ffffff',feet:'#ffffff',ruff:'#ffffff',eye:'#e0303a',ears:'round',earIn:'#5a4a5e',mask:'low',ex:['hatbow']},
  butterfly:{t:'chim',name:'Butterfly Cake',who:'Castorice',fur:'#cbb8f2',fur2:'#ffffff',face:'#f2ecff',feet:'#b8a2ea',ruff:'#ffffff',eye:'#9a5ae0',ears:'cat',earIn:'#f2c4e8',horn:'uni',hornC:'#fff2d8',wings:'butterfly',wingC:'#7a4ad0',wingC2:'#2a1a4a'},
  oatmeal:{t:'chim',name:'Oatmeal',who:'Aglaea',fur:'#f6e2a8',fur2:'#ecd28a',face:'#fff6dc',feet:'#ecd28a',ruff:'#ffffff',eye:'#6fcf8a',eye2:'#f2c14e',ears:'round',earIn:'#ffd2b8',horn:'ram',hornC:'#e8b84a'},
  cyrup:{t:'chim',name:'Cyrup',who:'Cyrene',fur:'#ffc8e6',fur2:'#ffb0dc',face:'#fff0f8',feet:'#ffb0dc',ruff:'#c8f2ff',ruff2:'#fff2b0',eye:'#a25ae0',ears:'feather',earIn:'#ffffff',wings:'feather',wingC:'#e6d8ff',wingC2:'#bfeaff'},
  dux:{t:'chim',name:'Dux Beast',who:'Cerydra',fur:'#3a8ae0',fur2:'#2a6ac8',face:'#ffffff',feet:'#1e2030',ruff:'#ffffff',eye:'#4fd0e0',ears:'round',earIn:'#9fd0ff',horn:'crown',hornC:'#f2c14e',mask:'low',ex:['quill']},
  gurgle:{t:'chim',name:'Gurgling Fish',who:'Hysilens',fur:'#4a3aa8',fur2:'#3a2a8a',face:'#e6e0ff',feet:'#2a2060',ruff:'#ffffff',eye:'#6ab8ff',ears:'round',earIn:'#a89ae8',horn:'antler',hornC:'#e03a4a',wings:'fin',wingC:'#8a6ae0',wingC2:'#5a3ab8'},
  vigethos:{t:'chim',name:'Vigethos',who:'Phainon',fur:'#eceaf2',fur2:'#c9c6d6',face:'#ffffff',feet:'#c9c6d6',ruff:'#ffffff',eye:'#5ab8ff',ears:'long',earIn:'#d8d4e6',nose:'#6a4a3a'},
  apple:{t:'chim',name:'Candied Apple',who:'Tribbie',fur:'#e2303a',fur2:'#c41e2a',face:'#fff2ee',feet:'#ffffff',ruff:'#ffffff',eye:'#5a8aff',ears:'round',earIn:'#ffc4c8',ex:['flower']},
  nanus:{t:'chim',name:'Nanus',who:'Anaxa',fur:'#a8d8c8',fur2:'#8ac4b2',face:'#e6f6f0',feet:'#8ac4b2',ruff:'#ffffff',eye:'#d9443a',ears:'round',earIn:'#d8f2ea',horn:'fin',hornC:'#2fb8d8',ex:['patch']},
  toasty:{t:'chim',name:'Toasty Dragon',who:'Dan Heng · Permansor Terrae',fur:'#2a2832',fur2:'#1c1a22',face:'#ffffff',feet:'#2a2832',ruff:'#9fe0f0',eye:'#3fd0c8',ears:'round',earIn:'#3fb8c8',horn:'antler',hornC:'#e8c25a',mask:'low',ex:['tufts']},
  lostmera:{t:'chim',name:'Lostmera',who:'Acheron',fur:'#4a3a6a',fur2:'#2e2246',face:'#efe8f8',feet:'#2e2246',ruff:'#ffffff',eye:'#b04ae0',ears:'cat',earIn:'#8a6ab0',mask:'low',ex:['fringe','lily']},
  kafkanon:{t:'chim',name:'Kafkanon',who:'Kafka',fur:'#8a2a4a',fur2:'#6a1a36',face:'#ffe8ef',feet:'#4a1426',ruff:'#ffffff',eye:'#d04ad0',ears:'cat',earIn:'#d88aa8',ex:['shades']},
  sugarcam:{t:'chim',name:'Sugarcrystal Camera',who:'March 7th',fur:'#ffc2d6',fur2:'#9cc8ff',face:'#fff2f6',feet:'#9cc8ff',ruff:'#ffffff',eye:'#5aa8ff',eye2:'#ff8ab0',ears:'cat',earIn:'#cfe6ff',ex:['camera','snow']},
  sesamepaste:{t:'chim',name:'Sesame Paste',who:'Mortenax Blade',fur:'#232a3a',fur2:'#171c28',face:'#3a4256',feet:'#171c28',ruff:'#e9e6ef',eye:'#e83a3a',ears:'cat',earIn:'#4a3a4a',ex:['bandage','tassel']}};
const HSR_KEYS=Object.keys(HSR);

/* ---------------- drawing ---------------- */
function hsrDraw(sp,stage,form,mood,crack,f){
  const N=HSR_N,g=new Array(N*N).fill(null),D=HSR[sp];
  const inb=(x,y)=>x>=0&&y>=0&&x<N&&y<N,put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(inb(x,y)&&c)g[y*N+x]=c},get=(x,y)=>inb(x,y)?g[y*N+x]:null;
  const spr=(name,x,y,pal)=>{const R=HSR_SPR[name];R.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.'&&pal[ch])put(x+i,y+j,pal[ch])}))};
  const outline=(c,skip=[])=>{const o=g.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(g[y*N+x])continue;
    if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const v=get(x+a,y+b);return v&&!skip.includes(v)}))o[y*N+x]=c}return o};
  if(mood==='dead')return hsrGrave(g,put,outline,D);
  if(stage===0)return hsrEgg(g,put,get,outline,crack);
  // design space is 64×64 with the ground at v=61; growth stages scale it about the bottom centre; 'q' breathes
  const s=[0,.6,.73,.87,1][stage],q=f==='q'?1:0,sx=s*(1+.035*q),sy=s*(1-.05*q),cx=32,base=61;
  const X=u=>cx+(u-32)*sx,Y=v=>base-(61-v)*sy,U=x=>32+(x+.5-cx)/sx,V=y=>61-(base-(y+.5))/sy;
  let pal={...D};
  if(form==='scruffy')for(const k in pal)if(typeof pal[k]==='string'&&pal[k][0]==='#')pal[k]=hsrMix(pal[k],'#8d8676',.35);
  if(mood==='sick')for(const k of ['fur','fur2','face'])if(pal[k])pal[k]=hsrMix(pal[k],'#a6d36a',.35);
  // fill every pixel whose design point passes test(u,v) with colour(u,v,x,y)
  const fill=(test,col)=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=U(x),v=V(y);if(test(u,v)){const c=col(u,v,x,y);if(c)g[y*N+x]=c}}};
  // a shaded ellipse (light from the top left), with a one-pixel checker where two tones meet
  const shade=(R,nx,ny,x,y)=>{const l=-.52*nx-.82*ny,r=nx*nx+ny*ny,t=l>.5&&r<.72?0:l>-.28?1:l>-.72?2:3,edge=t===1&&Math.abs(l+.28)<.07||t===2&&Math.abs(l+.72)<.06;return R[edge&&(x+y)%2?t+1:t]};
  const ell=(cu,cv,ru,rv,R,clip)=>fill((u,v)=>{const a=(u-cu)/ru,b=(v-cv)/rv;return a*a+b*b<=1&&(!clip||clip(u,v))},(u,v,x,y)=>shade(R,(u-cu)/ru,(v-cv)/rv,x,y));
  const flat=(cu,cv,ru,rv,c,clip)=>fill((u,v)=>{const a=(u-cu)/ru,b=(v-cv)/rv;return a*a+b*b<=1&&(!clip||clip(u,v))},()=>c);
  const big=stage>=2,detail=stage>=2;
  let face;
  if(D.t==='cake')face=hsrCake({pal,put,get,fill,ell,flat,spr,X,Y,s,q,detail,stage,shade,g,N});
  else face=hsrChim({pal,put,get,fill,ell,flat,spr,X,Y,s,q,detail,stage,mood});
  hsrFace({put,get,X,Y,s,big,mood,f,q,pal,face,stage});
  const ol=hsrMix(pal.t==='cake'?(pal.band2||pal.band):(pal.fur2||pal.fur),HSR_INK,.72);
  const o=outline(ol,[HSR_INK,'#ffffff','#ff8fb1','#7fd4ff','#bfe9ff','#ff3f55','#ff7a86']);
  if(form==='bright')for(const [x,y,v] of [[56,5,'#ffd25a'],[55,6,'#ffd25a'],[57,6,'#ffd25a'],[56,7,'#ffd25a'],[56,6,'#ffffff'],[7,14,'#ffd25a'],[59,22,'#fff4c2'],[6,30,'#fff4c2']])o[y*N+x]=v;
  return o}

/* a cat curled up under its cake: tail, body, the cake (band + puffy top), then details; returns where the face goes */
function hsrCake({pal:P,put,get,fill,ell,flat,spr,X,Y,s,q,detail,stage,shade,g,N}){
  const FUR=hsrRamp(P.fur),shadeBody=(nx,ny,x,y)=>shade(FUR,nx*.9,ny*.7,x,y),TOP=hsrRamp(P.top),BAND=hsrRamp(P.band),B2=P.band2?hsrRamp(P.band2):null,tl=!!P.tailL;
  // tail: a soft curl out of one side, its tip in another colour
  const tail=[];for(let i=0;i<=22;i++){const t=i/22,a=Math.PI*(.15+1.05*t),r=7-2*t;tail.push([(tl?11-r*Math.cos(a)-4*t:53+r*Math.cos(a)+4*t),55-r*Math.sin(a)*1.25,2.4-.5*t,t])}
  for(const [u,v,r,t] of tail)ell(u,v,r,r,t>.68?hsrRamp(P.tip||P.fur):hsrRamp(P.tail||P.fur));
  // body / face below the cake
  fill((u,v)=>{const a=Math.abs(u-32)/22.5,b=Math.abs(v-42)/17;return Math.pow(a,2.3)+Math.pow(b,2.3)<=1&&v<=58.5},(u,v,x,y)=>{
    const nx=(u-32)/22.5,ny=(v-44)/15,t=(u-9.5)/45;let c=shadeBody(nx,ny,x,y);
    if(P.fur2&&P.pat==='tabby'&&Math.abs(u-32)>13&&v>37&&v<54&&Math.round(v)%4===0)c=hsrRamp(P.fur2)[t<.6?1:2];   // tabby stripes on its sides
    if(P.fur2&&P.pat==='patch'&&Math.hypot(u-41,v-41)<6)c=hsrRamp(P.fur2)[t<.66?1:2];   // a patch over one eye
    if(P.fur2&&P.pat==='mask'&&Math.pow((u-32)/10.5,2)+Math.pow((v-52)/7.5,2)<=1)c=hsrRamp(P.fur2)[t<.6?0:1];   // a white muzzle and chest
    if(P.fur2&&!P.pat&&v>47&&Math.abs(u-32)<11)c=hsrRamp(P.fur2)[t<.6?0:1];   // a lighter muzzle and chest
    return c});
  // paws on the ground
  for(const pu of [25,39]){ell(pu,57,4.6,3.2,hsrRamp(P.fur2&&P.pat!=='mask'?P.fur:P.fur));if(detail){put(X(pu)-1,Y(58.5),hsrRamp(P.fur)[3]);put(X(pu)+1,Y(58.5),hsrRamp(P.fur)[3])}}
  // the cake band: a short cylinder whose front edge wraps the cat's head
  const k=u=>Math.sqrt(Math.max(0,1-Math.pow((u-32)/24.5,2))),topE=u=>14+5*k(u),botE=u=>31+4.5*k(u);
  fill((u,v)=>Math.abs(u-32)<=24.5&&v>=topE(u)-1&&v<=botE(u),(u,v,x,y)=>{
    const t=(u-7.5)/49;let R=BAND;if(B2&&(P.split?u>32:P.arch?v>botE(u)-6-2.5*Math.abs(Math.sin((u-7.5)/49*Math.PI*4)):v>botE(u)-5))R=B2;
    let c=t<.1?R[0]:t<.62?R[1]:t<.86?R[2]:R[3];
    if(P.ribs&&Math.round(u)%5===0)c=R[3];   // a bin's grooves
    if(P.gold&&Math.round(u)%9===0)c='#e8c25a';
    if(P.pix&&v>botE(u)-9&&((Math.floor(u/3)*7+Math.floor(v/3)*3)%5===0))c=['#6a5aff','#3fa8ff','#b05aff'][Math.floor(u/3)%3];   // pixel blocks
    if(P.swirl&&Math.abs(Math.sin(u*.55)*2.2+(v-25))<.7)c=P.swirl;
    if(v>botE(u)-1)c=R[3];   // its bottom edge
    return c});
  // icing drips over the band
  if(P.drip){const DR=hsrRamp(P.drip);fill((u,v)=>{if(Math.abs(u-32)>24.5)return false;const d=3.5+3*Math.abs(Math.sin(u*.9))+(Math.round(u)%9===0?4:0);return v>=topE(u)-1&&v<=topE(u)+d},(u,v)=>{const t=(u-7.5)/49;return t<.1?DR[0]:t<.7?DR[1]:DR[2]})}
  if(B2&&P.drip&&P.band2&&!P.split){}   // the lower stripe stays under the drips
  // the puffy top: a ring of soft lobes (like a flower) around a centre
  const before=g.slice(),bandC=new Set([...BAND,...(B2||[]),...(P.drip?hsrRamp(P.drip):[])]);
  const TOPS=P.top2?[TOP,hsrRamp(P.top2)]:[TOP];
  const lobes=7;for(let i=0;i<lobes;i++){const a=Math.PI*(1.07+i*.98/(lobes-1)*(lobes>1?1:0))*1;const ang=Math.PI*2*i/lobes+Math.PI/2;
    const lu=32+Math.cos(ang)*18.5,lv=14+Math.sin(ang)*4.2;ell(lu,lv,8.2,5,TOPS[i%TOPS.length])}
  ell(32,13.2,17,5.2,TOP);
  if(P.ribs)fill((u,v)=>{const a=(u-32)/18,b=(v-13)/4.5;return a*a+b*b<=1&&Math.round(u)%4===0},()=>TOP[2]);   // a bin lid's slots
  ell(32,12.6,4.2,2.2,hsrRamp(P.center||'#e8c25a'));   // the centre decoration
  for(let x=0;x<N;x++){let y0=-1;for(let y=0;y<N;y++)if(g[y*N+x]!==before[y*N+x])y0=y;   // a soft shadow under the overhanging top
    for(const dy of [1,2])if(y0>=0&&bandC.has(g[(y0+dy)*N+x]))g[(y0+dy)*N+x]=hsrMix(g[(y0+dy)*N+x],'#2a1d3f',dy===1?.32:.16)}
  if(P.rim)fill((u,v)=>{const a=(u-32)/24,b=(v-14.5)/6.2;const r=a*a+b*b;return r<=1&&r>.82&&v>14},()=>P.rim);
  // extras on the band and top (from Child on)
  const bx=u=>Math.round(X(u)),by=v=>Math.round(Y(v));
  if(detail){for(const [n,u,v,pp] of P.deco||[])spr(n,bx(u),by(v),pp);
    if(P.glasses)spr('glasses',bx(26.5),by(42),{g:'#3a2a24'});
    if(P.bandage){for(let i=0;i<6;i++)put(X(14)+i,Y(46)+(i>>1),'#f4efe8');}
    if(P.halo)for(let i=-6;i<=6;i++){put(X(32)+i,Y(3)+Math.round(Math.abs(i)<4?0:Math.abs(i)-3>1?1:0),P.halo)}
    if(P.wings){spr('wing',bx(1),by(18),{w:P.wings,b:'#cfd8ea'});const W=HSR_SPR.wing;W.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.')put(bx(63)-i,by(18)+j,ch==='w'?P.wings:'#cfd8ea')}))}}
  // the face sits in the fur under the band
  return{ey:Y(39.5),lx:X(24.5),rx:X(39.5),my:Y(51),cx:X(32),ew:7,eh:9,eye:P.eye,eye2:P.eye2,es:P.es,patch:P.patch,fur:P.fur,mouthOn:P.fur2&&(P.pat==='mask'||!P.pat)?P.fur2:P.fur}}

/* a round chimera: wings and tail behind, feet, body, ruff, head, ears and horns; returns where the face goes */
function hsrChim({pal:P,put,get,fill,ell,flat,spr,X,Y,s,q,detail,stage,mood}){
  const FUR=hsrRamp(P.fur),F2=hsrRamp(P.fur2||P.fur),FACE=hsrRamp(P.face||P.fur),RUFF=hsrRamp(P.ruff||'#ffffff'),FEET=hsrRamp(P.feet||P.fur2||P.fur);
  const bx=u=>Math.round(X(u)),by=v=>Math.round(Y(v));
  // wings behind
  if(P.wings&&detail){const W=hsrRamp(P.wingC),W2=hsrRamp(P.wingC2||P.wingC);
    for(const sd of [-1,1]){
      if(P.wings==='butterfly'){ell(32+sd*17,34,7,8,W);ell(32+sd*15,46,5,5,W2);flat(32+sd*18,33,2,2.5,'#ffffff')}
      else if(P.wings==='fin'){fill((u,v)=>{const du=(u-32)*sd;return du>12&&du<23&&v>36&&v<50&&(v-36)>(du-12)*.55},(u,v)=>W[(Math.round(v)%4<2)?1:2])}
      else{for(let i=0;i<4;i++)ell(32+sd*(14+i*2.6),30+i*3,5,3.2,i%2?W:W2)}}}
  // a tail
  if(P.ex&&P.ex.includes('quill')){for(let i=0;i<9;i++)ell(46+i*1.1,52-i*1.6,2.2-i*.12,2.2-i*.12,FUR);for(let i=0;i<6;i++)put(bx(57)+i,by(37)-i,'#1e2030')}
  // feet
  for(const fu of [24.5,39.5])ell(fu,58,5.2,3.4,FEET);
  // body and belly
  ell(32,47,14.5,11.5,FUR);
  flat(32,50,8.5,6,FACE[0]);
  // the cloud ruff: puffs around the neck, then two cloud paws in front
  const RUFFS=P.ruff2?[RUFF,hsrRamp(P.ruff2)]:[RUFF];
  [[18.5,40.5],[23.5,42],[29,42.8],[35,42.8],[40.5,42],[45.5,40.5]].forEach(([u,v],i)=>ell(u,v,4.6,3.8,RUFFS[i%RUFFS.length]));
  ell(24.5,48.5,4.8,4,RUFF);ell(39.5,48.5,4.8,4,RUFF);
  if(detail)for(const pu of [24.5,39.5]){put(X(pu)-1,Y(51.5),RUFF[2]);put(X(pu)+1,Y(51.5),RUFF[2])}
  // ears (behind the head)
  const earsOf={round:()=>{for(const sd of [-1,1]){ell(32+sd*13.5,14,5,5,F2);flat(32+sd*13.5,14.6,2.6,2.6,P.earIn)}},
    cat:()=>{for(const sd of [-1,1])fill((u,v)=>{const du=(u-32)*sd;return v>4.5&&v<17&&du>7&&du<19&&(v-4.5)*1.1>Math.abs(du-13)},(u,v)=>{const du=(u-32)*sd;return Math.abs(du-13)<(v-6)*.45&&v>9?P.earIn:F2[sd<0?1:2]})},
    long:()=>{for(const sd of [-1,1]){ell(32+sd*10,6,3.6,9,F2);flat(32+sd*10,7,1.6,6,P.earIn)}},
    feather:()=>{for(const sd of [-1,1])for(let i=0;i<3;i++)ell(32+sd*(14+i*2.5),12-i*2.4,4.2-i*.6,2.6,hsrRamp(P.earIn||'#ffffff'))}};
  (earsOf[P.ears]||earsOf.round)();
  // the head, with markings
  ell(32,26,17.5,15,FUR);
  if(P.mask==='cap')fill((u,v)=>{const a=(u-32)/17.5,b=(v-26)/15;return a*a+b*b<=1&&(v<23-Math.abs(u-32)*.25||Math.hypot(u-32,v-21)>30)},(u,v,x,y)=>F2[(u<30)?1:2]);
  if(P.mask==='low'){fill((u,v)=>{const a=(u-32)/17.5,b=(v-26)/15;return a*a+b*b<=1&&v<26.5-Math.max(0,6-Math.abs(u-32))*.7},(u,v,x,y)=>{const t=(u-14.5)/35;return t<.15?F2[0]:t<.65?F2[1]:F2[2]})}
  if(P.fur2&&!P.mask)fill((u,v)=>{const a=(u-32)/17.5,b=(v-26)/15;return a*a+b*b<=1&&v<15.5+Math.abs(u-32)*.12},(u,v)=>F2[u<30?1:2]);   // a darker crown
  flat(32,31,9.5,5.6,FACE[0],(u,v)=>{const a=(u-32)/17.5,b=(v-26)/15;return a*a+b*b<=.92});   // muzzle
  // horns and headgear (from Child on)
  if(detail&&P.horn){const H=hsrRamp(P.hornC);
    if(P.horn==='cow')for(const sd of [-1,1])for(let i=0;i<5;i++)ell(32+sd*(9+i*1.2),12-i*1.4,2-i*.2,2-i*.2,H);
    if(P.horn==='uni')for(let i=0;i<9;i++)flat(32,12-i*1.25,2.4-i*.22,1,H[i%2]);
    if(P.horn==='ram')for(const sd of [-1,1]){for(let i=0;i<16;i++){const a=i/15*Math.PI*1.5;ell(32+sd*(15+4.5*Math.cos(a)),15-4.2*Math.sin(a)+i*.18,2.3,2.3,H)}}
    if(P.horn==='antler')for(const sd of [-1,1]){for(let i=0;i<8;i++)ell(32+sd*(8+i*.9),11-i*1.3,1.4,1.4,H);for(let i=0;i<4;i++){ell(32+sd*(10.5+i*1.1),5.5-i*.4,1.2,1.2,H);ell(32+sd*(12.5+i*.4),8-i*1.2,1.1,1.1,H)}}
    if(P.horn==='crown'){fill((u,v)=>Math.abs(u-32)<8&&v>5.5&&v<11.5&&(v>8.5||[24.5,32,39.5].some(c=>Math.abs(u-c)<1.6&&v>5.5)),(u,v)=>v>9.8?H[2]:H[(Math.round(u)%3)?1:0]);put(X(32),Y(9.5),'#e0303a');put(X(27),Y(10),'#3fa8ff');put(X(37),Y(10),'#3fa8ff')}
    if(P.horn==='fin')fill((u,v)=>{const du=u-32;return v>2&&v<13&&du>-3&&du<6&&(v-2)>(du+3)*.7},(u,v)=>H[u<33?0:1])}
  // extras
  const ex=P.ex||[];
  if(detail){
    if(ex.includes('bow'))spr('bow',bx(27.5),by(8),{r:'#e0303a',d:'#9a1a22'});
    if(ex.includes('hatbow'))fill((u,v)=>Math.abs(u-32)<9&&v>7&&v<13&&Math.abs(u-32)>(v-7)*.9-2,(u,v)=>Math.abs(u-32)<2?'#5a1a22':'#a8222e');
    if(ex.includes('flower'))spr('flower',bx(37),by(9),{p:'#ffffff',c:'#5a8aff'});
    if(ex.includes('lily'))spr('lily',bx(39),by(10),{r:'#e0303a',g:'#2f6a4a'});
    if(ex.includes('collar'))for(let u=22;u<=42;u++){put(X(u),Y(39.5),'#3a5ac8');if(u===32){put(X(u),Y(41),'#f2c14e');put(X(u),Y(42),'#c9962a')}}
    if(ex.includes('shades'))spr('shades',bx(26.5),by(13),{k:'#1c1420',h:'#9a6aaa'});
    if(ex.includes('camera'))spr('cam',bx(28.5),by(44),{k:'#3a3a48',w:'#ffffff',b:'#7fb8ff'});
    if(ex.includes('snow'))spr('snow',bx(40),by(9),{w:'#ffffff',b:'#cfe6ff'});
    if(ex.includes('bandage'))for(let i=0;i<7;i++){put(X(13)+i,Y(14)+i,'#f4efe8');put(X(14)+i,Y(14)+i,'#d8d2c8')}
    if(ex.includes('tassel'))for(let i=0;i<5;i++)put(X(46),Y(30)+i,'#e03a3a');
    if(ex.includes('tufts'))for(const sd of [-1,1])ell(32+sd*17,22,3,4.5,hsrRamp('#3fb8c8'));
    if(ex.includes('fringe'))fill((u,v)=>{const a=(u-32)/17.5,b=(v-26)/15;return a*a+b*b<=1&&v<19.5+(u-24)*.35&&u<38},(u,v)=>F2[1])}
  return{ey:Y(24.5),lx:X(24.5),rx:X(39.5),my:Y(34),cx:X(32),ew:8,eh:9,eye:P.eye,eye2:P.eye2,es:'sparkle',patch:(P.ex||[]).includes('patch'),fur:P.fur,eyeOn:P.mask?P.fur2:P.fur,mouthOn:P.face||P.fur,nose:P.nose||'#ff8fae',chim:1}}

/* big shiny eyes and a small mouth, changed by the mood */
function hsrFace({put,get,X,Y,s,big,mood,f,q,pal,face:F,stage}){
  const k=stage===1?.72:stage===2?.82:stage===3?.92:1,ew=Math.max(4,Math.round(F.ew*k)),eh=Math.max(5,Math.round(F.eh*k)),ey=Math.round(F.ey-eh/2);
  const blink=f==='b'&&(mood==='normal'||mood==='focus'||mood==='sad'),m=blink?'blink':mood,ink=HSR_INK;
  const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return(.3*v[0]+.59*v[1]+.11*v[2])/255},lid=lum(F.eyeOn||F.fur||'#ffffff')<.32?'#e6dff0':ink;   // closed-eye lines show on dark fur
  const eyeAt=(x0,iris,right)=>{x0=Math.round(x0-ew/2);
    const arc=(dy,flip)=>{for(let i=0;i<ew;i++){const t=(i-(ew-1)/2)/((ew-1)/2),yy=Math.round((flip?-1:1)*(1-t*t)*2);put(x0+i,ey+Math.round(eh/2)+dy-yy,lid);if(ew>5)put(x0+i,ey+Math.round(eh/2)+dy-yy+1,lid)}};
    switch(m){
      case 'happy':case 'eat':arc(0,false);return;   // ^ ^
      case 'sleep':case 'blink':arc(1,true);return;   // closed
      case 'focus':for(let i=0;i<ew;i++){put(x0+i,ey+3,lid);put(x0+i,ey+4,lid)}for(let i=1;i<ew-1;i++)put(x0+i,ey+5,iris);return;
      case 'sick':for(let i=0;i<ew;i++){const a=i/ew*Math.PI*3;put(x0+ew/2+Math.cos(a)*i/2.2,ey+eh/2+Math.sin(a)*i/2.4,lid)}return;   // dizzy swirls
    }
    // a round eye: dark rim, iris lighter at the bottom, pupil, two shines
    const cxe=x0+(ew-1)/2,cye=ey+(eh-1)/2;
    for(let y=0;y<eh;y++)for(let x=0;x<ew;x++){const a=(x-(ew-1)/2)/(ew/2),b=(y-(eh-1)/2)/(eh/2),r=a*a+b*b;if(r>1)continue;
      let c=r>.62?ink:y<eh*.38?hsrMix(iris,ink,.45):y<eh*.7?iris:hsrMix(iris,'#ffffff',.35);
      if(Math.abs(a)<.32&&Math.abs(b)<.4&&F.es!=='star')c=ink;put(x0+x,ey+y,c)}
    if(F.es==='sleepy'&&m==='normal')for(let x=0;x<ew;x++){put(x0+x,ey,ink);put(x0+x,ey+1,pal.fur||'#ffffff');put(x0+x,ey+2,ink)}   // heavy lids: always dozing
    if(F.es==='star'){const S=HSR_SPR.star;if(ew>=6)S.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.')put(Math.round(cxe)-2+i,Math.round(cye)-2+j,'#fff6c8')}))}
    put(x0+1,ey+1,'#ffffff');put(x0+2,ey+1,'#ffffff');put(x0+1,ey+2,'#ffffff');if(eh>6)put(x0+2,ey+2,'#ffffff');
    if(F.es==='sparkle'&&ew>5){put(x0+ew-2,ey+eh-3,'#ffffff');put(x0+ew-3,ey+eh-2,'#ffffff')}else put(x0+ew-2,ey+eh-3,'#ffffff');
    if(m==='angry'){for(let i=0;i<ew;i++)put(x0+i,ey-2+Math.round((right?ew-1-i:i)*.35),ink)}
    if(m==='sad'){for(let i=0;i<ew;i++)put(x0+i,ey-2+Math.round((right?i:ew-1-i)*.3),ink)}};
  const L=F.lx,R=F.rx,dark=lum(F.mouthOn||F.fur||'#ffffff')<.32;
  if(F.patch&&m!=='happy'&&m!=='sleep'&&m!=='blink'){eyeAt(L,F.eye,false);   // an eyepatch with a gold star over the right eye
    const x0=Math.round(R-ew/2)-1;for(let y=-1;y<=eh;y++)for(let x=0;x<ew+2;x++)put(x0+x,ey+y,'#1c1a22');put(x0+Math.round(ew/2),ey+Math.round(eh/2),'#e8c25a');put(x0+Math.round(ew/2)-1,ey+Math.round(eh/2),'#c9962a');
    for(let i=0;i<ew+6;i++)put(x0-3+i,ey-2-Math.round(i*.25),'#1c1a22')}
  else{eyeAt(L,F.eye,false);eyeAt(R,F.eye2||F.eye,true)}
  // blush
  if(!dark&&m!=='sick'&&m!=='sad'&&m!=='angry')for(const [x,d] of [[L,-1],[R,1]]){const bx=Math.round(x+d*(ew/2-1)),by=ey+eh+1;put(bx,by,'#ff9fbf');put(bx+1,by,'#ff9fbf');put(bx-1,by,'#ffc4d6')}
  // mouth
  const cx=Math.round(F.cx),my=Math.round(F.my),pink='#ff6f91',mink=dark?'#e6dff0':ink;
  if(F.chim&&F.nose){put(cx,my-2,F.nose);put(cx-1,my-2,F.nose)}
  const w3=()=>{put(cx-2,my,mink);put(cx-1,my+1,mink);put(cx,my,mink);put(cx+1,my+1,mink);put(cx+2,my,mink)};   // :3
  if(mood==='eat'&&f==='o'||mood==='happy'||m==='hungry'){for(let x=-1;x<=1;x++)put(cx+x,my,ink);put(cx-2,my+1,ink);put(cx+2,my+1,ink);for(let x=-1;x<=1;x++)put(cx+x,my+1,pink);for(let x=-1;x<=1;x++)put(cx+x,my+2,ink);
    if(m==='hungry'&&q)put(cx+2,my+3,'#bfe9ff')}
  else if(m==='sad'||m==='angry'){put(cx-2,my+1,mink);put(cx-1,my,mink);put(cx,my,mink);put(cx+1,my+1,mink)}
  else if(m==='sleep'||m==='focus')put(cx,my,mink),put(cx-1,my,mink);
  else w3();
  if(m==='sad')for(let i=0;i<3;i++)put(Math.round(L)-1,ey+eh+i,'#7fd4ff');
  if(m==='sick'){put(Math.round(R)+ew/2+2,ey-1,'#7fd4ff');put(Math.round(R)+ew/2+2,ey,'#7fd4ff');put(Math.round(R)+ew/2+1,ey,'#bfe9ff');
    for(let i=0;i<7;i++)put(cx+1+i,my+1-Math.floor(i/2),i<2?'#ff4d5e':i===6?'#b9b4c8':'#ffffff')}   // a thermometer
  if(m==='angry'){const mx=Math.round(R)+ew,my0=ey-8,c=q?'#ff7a86':'#ff3f55';['.X.X.','XX.XX','.....','XX.XX','.X.X.'].forEach((r,yy)=>[...r].forEach((ch,xx)=>{if(ch==='X')put(mx+xx,my0+yy,c)}))}}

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
function hsrGrave(g,put,outline,D){const N=HSR_N,S=['#d6d0e2','#b3acc6','#8a83a0','#625b78'],c=D?(D.t==='cake'?D.top:D.fur):'#ffb3c4';
  for(let y=12;y<54;y++)for(let x=18;x<46;x++){const dx=(x+.5-32)/14,dy=(y+.5-26)/14;if(y<26&&dx*dx+dy*dy>1)continue;const l=-.5*(x-32)/14-.86*(y-26)/24;g[y*N+x]=l>.55?S[0]:l>-.15?S[1]:l>-.6?S[2]:S[3]}
  for(let y=22;y<42;y++){put(31,y,S[3]);put(32,y,S[3])}for(let x=26;x<38;x++){put(x,28,S[3]);put(x,29,S[3])}
  for(let x=10;x<54;x++){put(x,54,'#4f7f44');put(x,55,'#3d6535');put(x,56,'#3d6535')}
  for(const [x,y] of [[14,52],[16,51],[48,52],[50,50],[20,52],[44,53]]){put(x,y,'#5f9b52');put(x,y-1,'#5f9b52')}
  for(const [x,y] of [[14,50],[50,48],[20,50],[44,51]])for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])put(x+a,y+b,(a||b)?c:'#fff4c2');
  return outline('#3a3250',['#4f7f44','#3d6535','#5f9b52'])}
