// ===== PX: biblioteca de pixel art própria (desenhada em código, sem imagens externas) =====
// 1 "pixel de arte" = PX.U unidades do mundo (3). Tudo é desenhado sem suavização.
// PX.creature(cor,frame) · PX.ball() · PX.player(cor) · PX.saw(fase) · PX.spikes() · PX.tile(nome) · PX.deco(nome)
// PX.draw(ctx,canvas,x,y,escala,flip,ax,ay) · PX.panel · PX.circle · PX.line · PX.sky · PX.hills · PX.icon(nome,cor)
'use strict';
window.PX=(function(){
const U=3;
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const hx=c=>{c=c.replace('#','');if(c.length===3)c=c.split('').map(x=>x+x).join('');return[parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)];};
const rgb=a=>'rgb('+a.map(v=>Math.max(0,Math.min(255,Math.round(v)))).join(',')+')';
const shade=(c,f)=>rgb(hx(c).map(v=>v*f));
const light=(c,f)=>rgb(hx(c).map(v=>v+(255-v)*f));
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function fromRows(rows,pal){const h=rows.length,w=rows[0].length,c=cv(w,h),x=c.getContext('2d');
  rows.forEach((r,j)=>{if(r.length!==w)console.warn('PX linha torta',j,r.length,w);for(let i=0;i<w;i++){const k=r[i];if(k==='.'||!pal[k])continue;x.fillStyle=pal[k];x.fillRect(i,j,1,1);}});return c;}
function pal(c){return{a:c,b:shade(c,.7),c:light(c,.45),o:shade(c,.38),w:'#ffffff',k:'#1d1426',f:'#43281c',y:'#ffd43b',r:'#e8453c',g:'#6fcf4a'};}
// ---------- bichinho de lã 12x12 ----------
const BODY=['...oooooo...','.ooaaaaaaoo.','.oacaaaaaabo','oaawwaawwabo','oaawkaawkabo','oaaaaaaaaabo','obaabaabaabo','obbaabaabbbo','.obbbbbbbbo.','..oooooooo..'];
const FEET={idle:['..ff....ff..','.fff....fff.'],w1:['...ff..ff...','..fff..fff..'],w2:['.ff......ff.','fff......fff'],jump:['..ff....ff..','............'],dead:['............','............']};
const crCache={};
function creature(col,fr){fr=fr||'idle';const k=col+fr;if(crCache[k])return crCache[k];
  const rows=BODY.concat(FEET[fr]);const c=fromRows(rows,pal(col));crCache[k]=c;return c;}
// ---------- jogador de futsal (visto de cima) 12x12 e bola 6x6 ----------
const PL=['...oooooo...','..oaaaaaao..','.oaacaaaaao.','oaacaaaaaabo','oaaaaaaaaabo','oaaaaaaaaabo','oaaaaaaaaabo','oaaaaaaaabbo','oabaaaaabbbo','.obbbbbbbbo.','..obbbbbbo..','...oooooo...'];
const plC={};
function player(col,dark){const k=col+dark;return plC[k]||(plC[k]=fromRows(PL,Object.assign(pal(col),{o:dark||shade(col,.38)})));}
let BALL;
function ball(){return BALL||(BALL=fromRows(['.oooo.','owwkwo','owkkwo','owwkwo','owwwwo','.oooo.'],{o:'#1d1426',w:'#ffffff',k:'#2a2233'}));}
// ---------- serra 14x14 (2 fases) ----------
const sawC={};
function saw(ph){ph=ph&1;if(sawC[ph])return sawC[ph];const c=cv(14,14),x=c.getContext('2d');
  for(let j=0;j<14;j++)for(let i=0;i<14;i++){const dx=i-6.5,dy=j-6.5,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
    const tooth=Math.sin(a*8+ph*Math.PI/8*1)>.15?6.9:5.7;if(r>tooth)continue;
    x.fillStyle=r<1.6?'#5a5a72':r<3?'#8c8ca6':r>tooth-1.1?'#cfd2e6':'#aab0cc';
    if(r>=tooth-.7&&r<tooth)x.fillStyle='#f4f5ff';x.fillRect(i,j,1,1);
    if(r>tooth-1.5&&Math.sin(a*8+ph*Math.PI/8)<-.2)x.fillStyle='#8a8fae',x.fillRect(i,j,1,1);}
  return sawC[ph]=c;}
// ---------- espinhos 16x8 ----------
let SPK;function spikes(){if(SPK)return SPK;return SPK=fromRows(['.......oo.......','......oiio......','......oiio......','.....oiiiio.....','.....oiiiio.....','....oiiiiiio....','....oiiiiiio....','...oiiiiiiiio...'].map(r=>r),{o:'#5a5a78',i:'#dfe3f5'});}
// ---------- tiles 16x16 ----------
const tileC={};
function tile(n){if(tileC[n])return tileC[n];const c=cv(16,16),x=c.getContext('2d'),r=rng(n.length*977+n.charCodeAt(0)*31);const P=(i,j,col)=>{x.fillStyle=col;x.fillRect(i,j,1,1);};
  const fillR=(col)=>{x.fillStyle=col;x.fillRect(0,0,16,16);};
  if(n==='dirt'||n==='grass'){fillR('#7a4e2e');for(let k=0;k<26;k++){P(r()*16|0,r()*16|0,r()<.5?'#6a4026':'#8e5e38');}
    for(let k=0;k<4;k++){const i=r()*14|0,j=r()*14|0;P(i,j,'#a88a6a');P(i+1,j,'#8c6e52');P(i,j+1,'#8c6e52');}
    if(n==='grass'){for(let i=0;i<16;i++){const d=(i*7%5<2)?5:4;for(let j=0;j<d;j++)P(i,j,j===0?'#8ce05a':j<3?'#5cba3c':'#3d8f2e');if(i%3===0)P(i,d,'#3d8f2e');}
      for(let i=1;i<16;i+=4)P(i,0,'#c4f58a');for(let i=0;i<16;i++)P(i,5+(i*7%5<2?1:0),'#4a2f1c');}}
  else if(n==='stone'||n==='stonetop'){fillR('#6a4a86');for(let j=0;j<16;j+=4){x.fillStyle='#3e2a52';x.fillRect(0,j+3,16,1);const o=(j/4%2)*4;for(let i=o;i<16+8;i+=8){x.fillRect(i%16,j,1,3);}}
    for(let j=0;j<16;j+=4){const o=(j/4%2)*4;for(let i=o;i<16+8;i+=8){P((i+2)%16,j,'#8e6cae');P((i+3)%16,j,'#8e6cae');}}
    for(let k=0;k<14;k++)P(r()*16|0,r()*16|0,'#5a3c74');
    if(n==='stonetop'){x.fillStyle='#b78ae0';x.fillRect(0,0,16,2);x.fillStyle='#d9b8f5';for(let i=0;i<16;i+=3)P(i,0,'#f0dcff');x.fillStyle='#3e2a52';x.fillRect(0,2,16,1);}}
  else if(n==='plank'){fillR('#c0823f');x.fillStyle='#8a5420';x.fillRect(0,0,16,1);x.fillRect(0,15,16,1);x.fillStyle='#e4a65c';x.fillRect(0,1,16,2);
    x.fillStyle='#a56a2c';for(let k=0;k<5;k++)x.fillRect(r()*12|0,4+(r()*8|0),3,1);P(2,8,'#4a2c10');P(13,8,'#4a2c10');x.fillStyle='#8a5420';x.fillRect(0,0,1,16);}
  else if(n==='door'){fillR('#8a5a30');for(let i=0;i<16;i+=5){x.fillStyle='#5e3a1a';x.fillRect(i,0,1,16);x.fillStyle='#a8743c';x.fillRect(i+1,0,1,16);}
    x.fillStyle='#4a4a62';x.fillRect(0,3,16,2);x.fillRect(0,11,16,2);x.fillStyle='#8e92b0';x.fillRect(0,3,16,1);x.fillRect(0,11,16,1);P(2,4,'#d8dcf0');P(13,4,'#d8dcf0');P(2,12,'#d8dcf0');P(13,12,'#d8dcf0');}
  else if(n==='sand'){fillR('#e8cf8f');for(let k=0;k<30;k++)P(r()*16|0,r()*16|0,r()<.5?'#d8bb78':'#f4e2ae');}
  return tileC[n]=c;}
// ---------- decoração ----------
const decoC={};
function blob(w,h,col,fn,hi,sh){const c=cv(w,h),x=c.getContext('2d');for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v=fn(i+.5,j+.5);if(v>1)continue;x.fillStyle=(v>.72&&sh)?sh:(v<.2&&hi&&j<h*.5)?hi:col;x.fillRect(i,j,1,1);}return c;}
function deco(n){if(decoC[n])return decoC[n];let c;
  if(n==='cloud'){c=cv(22,9);const x=c.getContext('2d');const bl=[[6,6,5],[11,4,5],[16,6,5],[11,7,6]];for(let j=0;j<9;j++)for(let i=0;i<22;i++){let hit=false,low=false;for(const[cx,cy,r]of bl){const d=Math.hypot(i+.5-cx,(j+.5-cy)*1.15);if(d<r){hit=true;}}if(hit){x.fillStyle=j>=6?'#e4c0d8':'#fff0f4';x.fillRect(i,j,1,1);}}}
  else if(n==='tree'){c=cv(14,20);const x=c.getContext('2d');x.fillStyle='#4a2c1c';x.fillRect(6,15,2,5);x.fillStyle='#6a4028';x.fillRect(6,15,1,5);
    for(let L=0;L<4;L++){const y0=L*3.4|0,w=3+L*3;for(let j=0;j<6;j++){const ww=Math.min(14,Math.round(1+(j/5)*w*1));const xx=7-ww/2|0;x.fillStyle=j<2?'#4cb04a':'#2f8a3c';x.fillRect(xx,y0+j,ww,1);x.fillStyle='#1f6a2e';x.fillRect(xx+ww-1,y0+j,1,1);}}
    x.fillStyle='#7ee07a';x.fillRect(7,0,1,1);x.fillRect(6,3,1,1);x.fillRect(5,6,1,1);}
  else if(n==='bush'){c=blob(14,8,'#3a9a3a',(i,j)=>Math.hypot((i-7)/7,(j-8)/8.2),'#6fd45a','#277a2e');}
  else if(n==='rock'){c=blob(12,8,'#8a7a9a',(i,j)=>Math.hypot((i-6)/6.2,(j-8)/8.5),'#b8aac8','#5e5072');}
  else if(n==='flower'){c=fromRows(['..r..','.rrr.','..r..','..g..','.gg..'],{r:'#ff6a8a',g:'#3a9a3a'});}
  else if(n==='mush'){c=fromRows(['..rrr..','.rwrrr.','rrrrwrr','..www..','..www..'],{r:'#e8453c',w:'#fff4e0'});}
  return decoC[n]=c;}
// ---------- ícones 8x8 ----------
const icoC={};
function icon(n,col){const k=n+(col||'');if(icoC[k])return icoC[k];let c;
  if(n==='skull')c=fromRows(['.wwwww.','wwwwwww','wkkwkkw','wkkwkkw','wwwkwww','.wwwww.','.w.w.w.'],{w:'#f4f0ff',k:'#1d1426'});
  else if(n==='clock')c=fromRows(['..ooo..','.owwwo.','owwkwwo','owwkkwo','owwwwwo','.owwwo.','..ooo..'],{o:'#1d1426',w:'#ffe9a8',k:'#1d1426'});
  else if(n==='yarn')c=creature(col||'#ff6b6b','idle');
  else if(n==='heart')c=fromRows(['.rr.rr.','rrrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'],{r:col||'#ff4a6a'});
  else if(n==='star')c=fromRows(['...y...','..yyy..','yyyyyyy','.yyyyy.','.yy.yy.','y.....y'],{y:col||'#ffd43b'});
  else if(n==='flag')c=fromRows(['oooooo.','orrrrr.','orrrrrr','orrrrr.','oooooo.','o......','o......','o......'],{o:'#d8d0c0',r:col||'#7cff6b'});
  return icoC[k]=c;}
// ---------- desenho ----------
function draw(c,im,x,y,sc,flip,ax,ay){sc=sc||U;const w=im.width*sc,h=im.height*sc;c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);
  c.drawImage(im,-w*(ax==null?.5:ax),-h*(ay==null?.5:ay),w,h);c.restore();}
function tiles(c,t,x,y,w,h,vx0,vx1){const im=tile(t),S=16*U;c.save();c.imageSmoothingEnabled=false;c.beginPath();c.rect(x,y,w,h);c.clip();
  const a=Math.max(x,vx0==null?x:vx0),b=Math.min(x+w,vx1==null?x+w:vx1);
  for(let tx=Math.floor((a-x)/S)*S+x;tx<b;tx+=S)for(let ty=y;ty<y+h;ty+=S)c.drawImage(im,tx,ty,S,S);c.restore();}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
// painel com cantos "escada" e sombra dura
function panel(c,x,y,w,h,o){o=o||{};const f=o.fill||'#2b1d3c',b=o.border||'#0f0a18',hi=o.hi||light(f.charAt(0)==='#'?f:'#2b1d3c',.18),u=o.u||U;
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
  if(o.shadow!==false){c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x+u,y+u*2,w,h);}
  c.fillStyle=b;c.fillRect(x+u,y,w-2*u,h);c.fillRect(x,y+u,w,h-2*u);
  c.fillStyle=f;c.fillRect(x+u,y+u,w-2*u,h-2*u);
  if(o.bevel!==false){c.fillStyle=hi;c.fillRect(x+u*2,y+u,w-4*u,u);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+u*2,y+h-2*u,w-4*u,u);}}
// círculo/arco em pixels (passo u)
function circle(c,cx,cy,r,col,o){o=o||{};const u=o.u||U,fill=!!o.fill,th=o.th||u,a0=o.a0==null?0:o.a0,a1=o.a1==null?Math.PI*2:o.a1;c.fillStyle=col;
  if(fill){c.beginPath();for(let j=-r;j<=r;j+=u)for(let i=-r;i<=r;i+=u)if(Math.hypot(i+u/2,j+u/2)<=r)c.rect(Math.round((cx+i)/u)*u,Math.round((cy+j)/u)*u,u,u);c.fill();return;}
  const n=Math.max(12,Math.ceil(Math.abs(a1-a0)*r/u*1.4));const seen={};
  for(let k=0;k<=n;k++){const a=a0+(a1-a0)*k/n,px=Math.round((cx+Math.cos(a)*r)/u)*u,py=Math.round((cy+Math.sin(a)*r)/u)*u,key=px+','+py;if(seen[key])continue;seen[key]=1;c.fillRect(px,py,th,th);}}
// retângulo vazado e elipse cheia em pixels
function box(c,x,y,w,h,col,th){th=th||U;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),th);c.fillRect(Math.round(x),Math.round(y+h-th),Math.round(w),th);c.fillRect(Math.round(x),Math.round(y),th,Math.round(h));c.fillRect(Math.round(x+w-th),Math.round(y),th,Math.round(h));}
function ell(c,cx,cy,rx,ry,col,u){u=u||U;if(col)c.fillStyle=col;c.beginPath();for(let j=-ry;j<=ry;j+=u)for(let i=-rx;i<=rx;i+=u){const a=(i+u/2)/rx,b=(j+u/2)/ry;if(a*a+b*b<=1)c.rect(Math.round((cx+i)/u)*u,Math.round((cy+j)/u)*u,u,u);}c.fill();}
// linha em pixels
function line(c,x0,y0,x1,y1,col,u,dash){u=u||U;c.fillStyle=col;const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/u));let last='';
  for(let k=0;k<=n;k++){if(dash&&((k/dash)|0)%2)continue;const px=Math.round((x0+(x1-x0)*k/n)/u)*u,py=Math.round((y0+(y1-y0)*k/n)/u)*u,key=px+','+py;if(key===last)continue;last=key;c.fillRect(px,py,u,u);}}
// céu em faixas
function sky(c,w,h,stops,bands){bands=bands||stops.length*2;const bh=Math.ceil(h/bands);for(let i=0;i<bands;i++){const t=i/(bands-1),s=t*(stops.length-1),a=Math.floor(s),b=Math.min(stops.length-1,a+1),f=s-a,A=hx(stops[a]),B=hx(stops[b]);
  c.fillStyle=rgb(A.map((v,k)=>v+(B[k]-v)*f));c.fillRect(0,i*bh,w,bh+1);}}
// colinas em degraus: fn(x)->altura; desenha colunas ate "bottom"
function hills(c,w,baseY,col,fn,step,bottom){step=step||U*2;c.fillStyle=col;c.beginPath();c.moveTo(0,bottom);for(let x=0;x<w;x+=step){const y=Math.round((baseY-fn(x))/step)*step;c.lineTo(x,y);c.lineTo(x+step,y);}c.lineTo(w,bottom);c.closePath();c.fill();}
return{U,box,ell,hx,rgb,shade,light,rng,fromRows,creature,player,ball,saw,spikes,tile,tiles,deco,icon,draw,rect,panel,circle,line,sky,hills};
})();
