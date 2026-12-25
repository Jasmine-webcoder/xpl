'use strict';
/* The pet's room: one pixel picture (ROOM_W×ROOM_H art pixels) drawn here and kept as an image, shown behind the pet by
   .pr-stage in styles.css. A phone shows the middle of it (about 120 wide: window, shelf, lamp, plant), a big window also
   shows the bed and the bookcase on the sides. Our own design; the walls, rug and blanket follow the theme's colour.
   roomArt(sky, lit, acc): sky 'day' | 'dusk' | 'night' in the window · lit: the lamp is on · acc: [r,g,b]. */
const ROOM_W=320,ROOM_H=96,ROOM_FLOOR=67;
const ROOM_ART=new Map();
function roomArt(sky,lit,acc){const key=[sky,lit,acc].join('|');let u=ROOM_ART.get(key);if(u)return u;
  const cv=document.createElement('canvas');cv.width=ROOM_W;cv.height=ROOM_H;const x=cv.getContext('2d'),im=x.createImageData(ROOM_W,ROOM_H);
  roomPixels(sky,lit,acc).forEach((c,i)=>{im.data.set(c,i*4);im.data[i*4+3]=255});
  x.putImageData(im,0,0);ROOM_ART.clear();ROOM_ART.set(key,u=cv.toDataURL());return u}

function roomPixels(sky,lit,acc){
  const W=ROOM_W,H=ROOM_H,F=ROOM_FLOOR,C=W/2,g=new Array(W*H),glow=new Uint8Array(W*H);   // glow: gives its own light, so the dark leaves it alone
  const rgb=c=>typeof c==='string'?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):c,mix=(a,b,t)=>{a=rgb(a);b=rgb(b);return a.map((v,i)=>v+(b[i]-v)*t)};
  const R=(x,y,w,h,c,gl)=>{c=rgb(c);for(let j=Math.max(0,y);j<Math.min(H,y+h);j++)for(let i=Math.max(0,x);i<Math.min(W,x+w);i++){g[j*W+i]=c;glow[j*W+i]=gl?1:0}};
  const INK='#3b2a35',box=(x,y,w,h,c,hi,lo)=>{R(x,y,w,h,INK);R(x+1,y+1,w-2,h-2,c);if(hi)R(x+1,y+1,w-2,1,hi);if(lo)R(x+1,y+h-2,w-2,1,lo)};
  const art=(x,y,rows,pal,gl)=>rows.forEach((r,j)=>[...r].forEach((ch,i)=>{if(pal[ch])R(x+i,y+j,1,1,pal[ch],gl)}));
  const wood='#b07a4f',woodH='#cf9a68',woodL='#875636',cream='#fbeed8',A=mix(acc,'#ffffff',.08),AH=mix(acc,'#ffffff',.45),AL=mix(acc,'#2a1c3a',.38);

  /* wall: soft stripes, a rail, the skirting board */
  const wall=mix(mix(acc,'#c9b6a6',.52),'#ffffff',.12);
  R(0,0,W,F,wall);for(let i=0;i<W;i+=12)R(i,0,5,F,mix(wall,'#ffffff',.07));
  for(let j=5,k=0;j<48;j+=9,k++)for(let i=8+(k%2)*12;i<W;i+=24)R(i,j,1,1,mix(wall,'#ffffff',.4));
  const low=mix(wall,'#5b3f45',.2);R(0,50,W,F-50,low);for(let i=3;i<W;i+=12)R(i,52,1,F-55,mix(low,'#3b2a35',.16));
  R(0,49,W,1,mix(wall,'#ffffff',.45));R(0,50,W,1,mix(low,'#3b2a35',.25));
  R(0,F-4,W,4,cream);R(0,F-4,W,1,'#ffffff');R(0,F-1,W,1,'#b79c86');

  /* floor boards: wider towards you */
  const boards=[5,6,8,10];let y=F;boards.forEach((h,k)=>{const base=k%2?'#a86f49':'#b27a51';R(0,y,W,h,base);R(0,y,W,1,mix(base,'#ffffff',.12));R(0,y+h-1,W,1,'#7f5036');
    for(let i=(k*37)%46;i<W;i+=46+k*8){R(i,y,1,h,'#7f5036');R(i+6,y+2,9,1,mix(base,'#7f5036',.3));R(i+24,y+h-3,12,1,mix(base,'#7f5036',.3))}y+=h});

  /* window and curtains */
  const wx=C-51,wy=9,ww=36,wh=36,SKY={day:['#7cc6f2','#a5dcf8','#d6f1fb'],dusk:['#5a4a8c','#d9788a','#ffc07a'],night:['#141a40','#1f2a5c','#2f3f7a']}[sky];
  R(wx-1,wy-1,ww+2,wh+2,INK);R(wx,wy,ww,wh,cream);const px=wx+3,py=wy+3,pw=ww-6,ph=wh-6;
  R(px,py,pw,ph,SKY[1],1);R(px,py,pw,9,SKY[0],1);R(px,py+21,pw,9,SKY[2],1);for(let i=0;i<pw;i+=2){R(px+i,py+9,1,1,SKY[0],1);R(px+i+1,py+20,1,1,SKY[2],1)}
  if(sky==='night'){art(px+18,py+4,['.###..','##....','##....','##...#','.####.'],{'#':'#fff1b8'},1);for(const [a,b] of [[3,4],[10,8],[6,17],[24,18],[13,2],[20,24],[27,12]])R(px+a,py+b,1,1,'#ffffff',1)}
  else{art(px+(sky==='day'?19:5),py+(sky==='day'?3:16),['.####.','######','######','######','.####.'],{'#':sky==='day'?'#ffe37a':'#fff0b0'},1);
    const cl=sky==='day'?'#ffffff':'#f7a8a0';art(px+2,py+11,['...###....','.#######..','##########'],{'#':cl},1);art(px+18,py+16,['..###...','.######.'],{'#':cl},1)}
  const hill=sky==='night'?['#1b3140','#152634']:sky==='dusk'?['#5b5a6e','#47475c']:['#7fc27a','#62a868'];
  for(let i=0;i<pw;i++){const a=Math.round(4+2.4*Math.sin(i/5)),b=Math.round(3+1.8*Math.cos(i/4));R(px+i,py+ph-a,1,a,hill[0],1);R(px+i,py+ph-b+1,1,b-1,hill[1],1)}
  R(px+pw/2-1,py,2,ph,cream);R(px,py+ph/2-1,pw,2,cream);R(px+pw/2-1,py,1,ph,'#ffffff');
  R(wx-3,wy+wh,ww+6,3,INK);R(wx-2,wy+wh,ww+4,2,cream);
  R(wx-8,wy-4,ww+16,2,INK);R(wx-7,wy-4,ww+14,1,woodH);
  for(const s of [0,1])for(let j=0;j<wh+3;j++){const w=j<4?11:j<22?10-Math.floor((j-4)/5):6+Math.floor((j-22)/6),x0=s?wx+ww+5-w:wx-5;   // tied back in the middle
    for(let i=0;i<w;i++){const e=s?w-1-i:i;R(x0+i,wy-2+j,1,1,e===0||i===(s?0:w-1)?AL:e%3===1?AH:A)}if(j===21||j===22)R(x0,wy-2+j,w,1,'#ffd77a')}

  /* string lights along the top */
  for(let i=6;i<W;i++){if(i>wx-9&&i<wx+ww+9)continue;const v=(i%40)/40,d=2+Math.round(4*Math.sin(v*Math.PI));R(i,d-1,1,1,'#5a4450')}
  for(let i=16;i<W;i+=10){if(i>wx-11&&i<wx+ww+10)continue;const d=2+Math.round(4*Math.sin((i%40)/40*Math.PI)),c=lit?['#fff0a8','#ffc4d6','#bfe9ff'][(i/10|0)%3]:'#d9c9b8';R(i-1,d,2,3,c,lit);R(i-1,d-1,2,1,INK)}

  /* shelf with books, a star and a trailing plant */
  const sx=C+4,sy=25;R(sx,sy,44,4,INK);R(sx+1,sy+1,42,2,wood);R(sx+1,sy+1,42,1,woodH);R(sx+5,sy+4,2,3,INK);R(sx+35,sy+4,2,3,INK);
  const books=(x,y,hs)=>{for(const [w,h,c] of hs){R(x,y-h,w,h,INK);R(x+(w>3?1:0),y-h+1,w>3?w-2:w-1,h-1,c);if(w>3)R(x+1,y-h+3,w-2,1,mix(c,'#ffffff',.55));x+=w}return x};
  books(sx+3,sy,[[4,11,'#d9596b'],[4,13,'#4f86c6'],[5,10,'#f0b14a'],[4,12,'#6bab6f'],[4,9,'#a678c8']]);
  art(sx+24,sy-7,['...#...','..###..','#######','.#####.','..###..','.##.##.','.......'],{'#':'#ffd25a'});
  R(sx+35,sy-5,6,5,INK);R(sx+36,sy-4,4,4,'#e98a5b');art(sx+33,sy-11,['..g.G..g..','.gGg.gGg..','gG.ggG.gG.','.gGgGgGgg.','..gg.gG.gG','.........g','........gG','.........g','........g.'],{g:'#4f9a5a',G:'#7fc77a'});
  // a framed picture under the lights on the far side of the shelf
  const frame=(x,y,w,h,bg,rows,pal)=>{box(x,y,w,h,woodH);R(x+2,y+2,w-4,h-4,bg);art(x+Math.floor((w-rows[0].length)/2),y+Math.floor((h-rows.length)/2),rows,pal)};
  frame(C-86,14,24,20,mix(acc,'#1f1838',.55),['....#....','...###...','#########','.#######.','..#####..','.###.###.','.##...##.'],{'#':'#ffe08a'});
  frame(C+134,16,20,24,'#ffe9d2',['.rr.rr.','rrrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'],{r:'#e8677f'});

  /* floor lamp */
  const lx=C+52;R(lx-1,42,2,30,INK);R(lx-5,71,10,3,INK);R(lx-4,71,8,1,'#6d5561');
  for(let j=0;j<11;j++){const w=5+Math.floor(j/2.4);R(lx-w-1,31+j,w*2+2,1,INK,lit);R(lx-w,31+j,w*2,1,lit?(j<8?'#ffe9a0':'#ffd36a'):mix(cream,'#a58d86',j<8?.2:.4),lit)}R(lx-5,30,10,1,INK);R(lx-10,42,20,1,INK);
  /* floor plant */
  const fx=C-56;R(fx-7,62,14,12,INK);R(fx-6,63,12,10,'#e98a5b');R(fx-6,63,12,2,'#ffb07c');R(fx-5,71,10,2,'#c56a42');
  art(fx-11,41,['..........gg..........','....gg...gGGg...gg....','...gGGg..gGGg..gGGg...','...gGGGg.gGGg.gGGGg...','....gGGGggGGggGGGg....','.gg..gGGGgGGgGGGg..gg.','gGGg..gGGGGGGGGg..gGGg','gGGGgg.gGGGGGGg.ggGGGg','.gGGGGggGGGGGGggGGGGg.','..gGGGGGgGGGGgGGGGGg..','...ggGGGGgGGgGGGGgg...','.....gGGGGGGGGGGg.....','.......ggGGGGgg.......','.........gGGg.........','..........GG..........','..........gg..........','..........gg..........','..........gg..........','..........gg..........','..........gg..........','..........gg..........'],{g:'#3f8650',G:'#66b36a'});

  /* rug: ringed, with a bright rim, so it never reads as a shadow */
  for(let j=-9;j<=9;j++)for(let i=-58;i<58;i++){const r=((i+.5)/58)**2+(j/9.5)**2;if(r>1)continue;R(C+i,85+j,1,1,r>.9?AL:r>.72?AH:r>.62?A:r>.3?mix(acc,cream,.62):r>.22?A:mix(acc,cream,.42))}

  /* bed (left side) */
  const bx=C-144;box(bx,34,6,44,wood,woodH);box(bx+66,52,6,28,wood,woodH);R(bx+1,34,4,2,woodH);
  box(bx+5,58,62,18,cream,'#ffffff');box(bx+5,70,62,8,wood,woodH,woodL);
  R(bx+7,51,18,10,INK);R(bx+8,52,16,8,'#ffffff');R(bx+8,58,16,2,'#d9cfe6');
  R(bx+24,54,43,17,INK);R(bx+24,55,42,15,A);R(bx+24,55,42,2,AH);R(bx+24,55,5,15,AH);R(bx+24,57,1,13,AL);for(let i=36;i<66;i+=10)for(const j of [60,66])R(bx+i+(j>60?-5:0),j,2,2,'#ffe9b8');
  /* bookcase (right side) */
  const cx=C+78;box(cx,20,46,54,wood,woodH,woodL);for(const [j,hs] of [[37,[[4,11,'#6bab6f'],[4,12,'#d9596b'],[4,10,'#4f86c6'],[5,12,'#f0b14a'],[4,11,'#a678c8']]],[54,[[4,12,'#4f86c6'],[4,10,'#e98a5b'],[4,12,'#a678c8']]],[72,[[5,12,'#d9596b'],[4,13,'#f0b14a'],[4,11,'#6bab6f'],[4,12,'#4f86c6']]]]){
    R(cx+3,j-15,40,15,'#6f452c');R(cx+3,j-15,40,2,'#573420');books(cx+4,j,hs);R(cx+1,j,44,2,woodH)}
  art(cx+30,28,['.pp....pp.','pPPp..pPPp','pPPPppPPPp','.pPPPPPPp.','.pPkPPkPp.','.pPPnnPPp.','..pppppp..'],{p:'#a5705a',P:'#dba684',k:'#3b2a35',n:'#fbeed8'});   // a little bear
  R(cx+20,45,11,9,INK);R(cx+21,46,9,8,lit||sky!=='day'?'#fff0c0':'#f4e6d4');art(cx+34,45,['..b..','.bbb.','bbBbb','bBBbb','bbbbb','.bbb.'],{b:'#4f86c6',B:'#a9d0f5'});
  box(cx+24,60,18,12,AH);R(cx+25,65,16,1,AL);R(cx+32,64,2,3,'#ffd77a');
  art(cx+52,68,['.oooo.','oyyyro','oyyrro','oyrrbo','orrbbo','.oooo.'],{o:INK,y:'#ffd77a',r:'#ef7f8f',b:'#7fb8e6'});   // a ball

  /* light: warm around the lamp, moonlight under the window, darker everywhere else; in steps, so it stays pixel art */
  if(sky==='day'){for(let j=F;j<H;j++)for(let i=0;i<W;i++){const u=i-(wx+4)-(j-F)*.9;if(u>=0&&u<ww-8&&Math.abs(u-(ww-8)/2)>1)g[j*W+i]=mix(g[j*W+i],'#fff2c4',.17)}}
  else{const dark=sky==='dusk'?.2:lit?.42:.62,tint=sky==='dusk'?'#4a2a5a':'#0e0c2c';
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const n=j*W+i;if(glow[n])continue;let k=dark,c=g[n];
      if(lit){const d=Math.hypot(i-lx,(j-38)*1.05);k*=d<17?.15:d<31?.4:d<48?.65:d<70?.85:1;if(d<48)c=mix(c,'#ffc36a',d<17?.24:d<31?.15:.07)}
      else if(sky==='night'){const u=i-(wx+4)-(j-F)*.9;if(j>=F&&u>=0&&u<ww-8&&Math.abs(u-(ww-8)/2)>1)k*=.62}
      g[n]=mix(c,tint,k)}}
  return g.map(c=>c.map(Math.round))}
