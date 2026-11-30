// ===== Pega Caranguejo no Mangue =====
// Jogo de TV: cada jogador (controle genérico) cata caranguejos e leva pro barco antes da maré subir.
// Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, sWhistle, buzz.
'use strict';
(function(){
const CW=1600,CH=900,TIME=90,BAG=5,PR=24;
const COLS=['#FF5A5A','#4DA3FF','#FFD43B','#7CFF6B','#FF8AD8','#B98CFF','#FF9F40','#4DFFE0'];
const TYPES={c:{pts:1,sp:70,w:22,h:15,col:'#E8552B',dark:'#9c2f12'},g:{pts:3,sp:42,w:34,h:23,col:'#C9402A',dark:'#7a1e0e'},
  d:{pts:5,sp:165,w:22,h:15,col:'#FFD43B',dark:'#b08a00'},s:{pts:0,sp:85,w:24,h:16,col:'#3a7bd5',dark:'#1d4a8c'}};
const BOAT={x:20,y:330,w:160,h:240};
const ROOTS=[[420,190],[760,700],[980,260],[1250,560],[560,470],[1380,170],[1120,800]].map(([x,y])=>({x,y,r:34}));
const MUD=[[620,250,120,60],[880,560,150,70],[1300,380,110,80],[420,720,130,55],[1150,150,90,50],[700,840,120,40]].map(([x,y,a,b])=>({x,y,a,b}));
const HOLES=[[330,120],[520,330],[700,120],[640,640],[860,420],[900,820],[1060,120],[1080,620],[1220,320],[1300,760],[1420,520],[1480,240],[380,560],[1000,480]].map(([x,y])=>({x,y}));
const SPOTS=[];for(let i=0;i<90;i++)SPOTS.push([Math.random()*CW,Math.random()*CH,8+Math.random()*30,Math.random()]);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function create(players){
  const g={t:0,ph:'play',tide:CW+40,crabs:[],fl:[],spawnT:0,said:{},
    ps:players.map((p,i)=>{const a=(i/Math.max(1,players.length))*Math.PI*1.2-Math.PI*.6;
      return{id:p.id,name:p.name,bot:!!p.bot,col:COLS[i%COLS.length],x:260+Math.cos(a)*60,y:450+Math.sin(a)*200,vx:0,vy:0,fx:1,fy:0,
        bag:[],score:0,stun:0,dashT:0,dashCd:0,pushCd:0,lp:null,pull:null,ai:{t:0,press:0},wet:false};})};
  for(let i=0;i<6;i++)spawn(g,true);
  if(typeof sWhistle==='function')sWhistle(1);
  return g;
}
function bagW(p){return p.bag.length;}
function bagPts(p){return p.bag.reduce((s,t)=>s+TYPES[t].pts,0);}
function inBoat(p){return p.x>BOAT.x-10&&p.x<BOAT.x+BOAT.w+20&&p.y>BOAT.y-10&&p.y<BOAT.y+BOAT.h+10;}
function inMud(o){return MUD.some(m=>((o.x-m.x)/m.a)**2+((o.y-m.y)/m.b)**2<1);}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.3});}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='pick'){tone(t,.08,'square',520,880,.06);}
  else if(k==='big'){tone(t,.1,'square',300,700,.07);tone(t+.08,.12,'square',500,1100,.06);}
  else if(k==='gold'){[0,.07,.14].forEach((d,i)=>tone(t+d,.12,'triangle',880*(1+i*.25),0,.08));}
  else if(k==='siri'){noise(t,.15,'highpass',2500,1,.12);tone(t,.18,'sawtooth',300,120,.06);}
  else if(k==='push'){tone(t,.16,'sine',140,50,.25);noise(t,.08,'lowpass',900,.7,.12);}
  else if(k==='boat'){[0,.09,.18].forEach((d,i)=>tone(t+d,.14,'sine',660+i*220,0,.09));}
  else if(k==='splash'){noise(t,.5,'bandpass',700,.8,.2,.03);}
  else if(k==='pull'){tone(t,.06,'square',200,260,.05);}}
function say(g,key,txt){if(g.said[key])return;g.said[key]=1;if(typeof narrate==='function')narrate(txt);}

function spawn(g,init){
  const N=g.ps.length,max=Math.max(9,5+2*N);if(g.crabs.length>=max)return;
  const holes=HOLES.filter(h=>h.x<g.tide-60);if(!holes.length)return;
  const h=holes[Math.floor(Math.random()*holes.length)];
  let r=Math.random(),type=r<.62?'c':r<.78?'g':r<.86?'d':'s';
  if(type==='d'&&g.crabs.some(c=>c.type==='d'))type='c';
  if(init&&type==='d')type='c';
  addCrab(g,type,h.x,h.y,0);
  if(type==='d'&&!init){float(g,h.x,h.y-30,'DOURADO!','#FFD43B');if(typeof narrate==='function')narrate('Olha o dourado!');}
}
function addCrab(g,type,x,y,flee){
  const dir=Math.random()<.5?-1:1;g.crabs.push({type,x,y,vx:0,vy:0,dir,ang:(Math.random()-.5)*.5,tc:.5+Math.random()*2,flee:flee||0,leg:Math.random()*6,em:.5});
}
function dropBag(g,p,why){
  if(!p.bag.length)return;
  if(why==='water'){float(g,p.x,p.y-40,'A MARÉ LEVOU!','#7FE3FF');snd('splash');p.bag=[];return;}
  p.bag.forEach(t=>{const a=Math.random()*Math.PI*2;addCrab(g,t,p.x+Math.cos(a)*30,p.y+Math.sin(a)*30,1.4);});
  p.bag=[];
}

function tryPick(g,p){
  if(p.stun>0)return;
  let best=null,bd=1e9;
  g.crabs.forEach(c=>{const d=dist(p,c)-TYPES[c.type].w*.5;if(d>PR+26)return;const dot=((c.x-p.x)*p.fx+(c.y-p.y)*p.fy)/(Math.hypot(c.x-p.x,c.y-p.y)||1);const sc=d-dot*14;if(sc<bd){bd=sc;best=c;}});
  if(!best)return;
  if(best.type==='s'){p.stun=1.2;best.flee=1.5;float(g,p.x,p.y-44,'AI! BELISCÃO 🦀','#7FE3FF');snd('siri');buzzP(p);return;}
  if(bagW(p)>=BAG){float(g,p.x,p.y-44,'BALAIO CHEIO!','#FFD43B');return;}
  if(best.type==='g'){
    if(!p.pull||p.pull.c!==best||g.t-p.pull.t>1.3){p.pull={c:best,n:1,t:g.t};best.em=0;best.flee=0;float(g,best.x,best.y-28,'PUXA!','#fff');snd('pull');return;}
    p.pull.n++;p.pull.t=g.t;if(p.pull.n<3){float(g,best.x,best.y-28,'PUXA!','#fff');snd('pull');return;}
  }
  p.pull=null;g.crabs.splice(g.crabs.indexOf(best),1);p.bag.push(best.type);
  const T=TYPES[best.type];float(g,best.x,best.y-24,best.type==='d'?'+5 DOURADO!':(best.type==='g'?'+3 GRANDÃO':'+1'),best.type==='d'?'#FFD43B':'#fff');
  snd(best.type==='d'?'gold':best.type==='g'?'big':'pick');
}
function buzzP(p){}
function tryPush(g,p){
  if(p.stun>0||p.pushCd>0)return;p.pushCd=1;let hit=false;
  g.ps.forEach(q=>{if(q===p||q.sw>0)return;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1;if(d>PR*2+34)return;
    if(d>PR*2+12&&(dx*p.fx+dy*p.fy)/d<.2)return;
    q.vx+=dx/d*560;q.vy+=dy/d*560;q.stun=Math.max(q.stun,.45);hit=true;
    if(q.bag.length){float(g,q.x,q.y-44,'DERRUBOU!','#FF8A3D');dropBag(g,q,'push');}});
  p.vx+=p.fx*120;p.vy+=p.fy*120;if(hit)snd('push');
}

function botInput(g,p,dt){
  const ai=p.ai;let tx=null,ty=null,pick=false,push=false;
  const full=bagW(p)>=BAG,late=TIME-g.t<14,load=bagPts(p);
  if(p.bag.length&&(full||load>=4||late||p.x>g.tide-160)){tx=BOAT.x+BOAT.w/2;ty=BOAT.y+BOAT.h/2;}
  else{let best=null,bs=-1e9;g.crabs.forEach(c=>{if(c.type==='s'||c.x>g.tide-30)return;const v=TYPES[c.type].pts,d=dist(p,c);const s=v*120-d-(c.type==='g'?90:0);if(s>bs){bs=s;best=c;}});
    if(best){tx=best.x;ty=best.y;if(dist(p,best)<PR+30){ai.press-=dt;if(ai.press<=0){pick=true;ai.press=best.type==='g'?.28:.35+Math.random()*.3;}}}
    else{tx=700;ty=450;}}
  g.ps.forEach(q=>{if(q===p||!q.bag.length)return;const d=dist(p,q);if(d<PR*2+20&&p.pushCd<=0&&Math.random()<dt*1.2)push=true;});
  let jx=0,jy=0;if(tx!=null){const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);if(d>8){jx=dx/d;jy=dy/d;}}
  if(p.x>g.tide-70){jx=-1;jy=0;}
  return{jx:jx*.88,jy:jy*.88,pick,push,run:false};
}

function step(g,dt,inputs){
  if(g.ph!=='play'){g.fl.forEach(f=>f.t-=dt);g.fl=g.fl.filter(f=>f.t>0);return;}
  g.t+=dt;const f=clamp(g.t/TIME,0,1);g.tide=CW+40-(CW*.47+40)*Math.pow(f,1.5);
  if(TIME-g.t<35)say(g,'mare','A maré tá subindo!');
  if(g.t>=TIME){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);
    const w=rank(g)[0];if(w&&typeof narrate==='function')narrate(w.score>0?`${w.name} é o rei do mangue!`:'Ninguém pegou nada!');return;}
  g.spawnT-=dt;if(g.spawnT<=0){g.spawnT=.55;spawn(g);}
  // jogadores
  g.ps.forEach((p,i)=>{
    p.stun=Math.max(0,p.stun-dt);p.dashT=Math.max(0,p.dashT-dt);p.dashCd=Math.max(0,p.dashCd-dt);p.pushCd=Math.max(0,p.pushCd-dt);
    if(p.sw>0){p.sw-=dt;p.swT=(p.swT||0)+dt;p.x=Math.min(p.x+75*dt,CW-70);p.y=p.swy+Math.sin(p.swT*5)*28;p.vx=p.vy=0;
      if(p.sw<=0){p.x=BOAT.x+BOAT.w+40;p.y=clamp(BOAT.y+BOAT.h/2+(Math.random()-.5)*BOAT.h*.8,PR,CH-PR);p.fx=1;p.fy=0;p.stun=.5;p.lp=null;
        float(g,p.x,p.y-44,'💦 PLOFT!','#7FE3FF');snd('pull');}
      return;}
    let inp;
    if(p.bot)inp=botInput(g,p,dt);
    else{const c=inputs[p.id],j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)?c.b:[],cnt=k=>Array.isArray(b[k])?(b[k][0]|0):0;
      const now=[cnt(0),cnt(1),cnt(2)];if(!p.lp)p.lp=now.slice();
      inp={jx:clamp((+j[0]||0)/100,-1,1),jy:clamp((+j[1]||0)/100,-1,1),pick:now[0]!==p.lp[0],push:now[1]!==p.lp[1],run:now[2]!==p.lp[2]};p.lp=now;}
    let mx=inp.jx,my=inp.jy,m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m;m=1;}
    if(m>.15){p.fx=mx/m;p.fy=my/m;}
    if(p.stun>0){mx=my=0;}
    else{if(inp.pick)tryPick(g,p);if(inp.push)tryPush(g,p);if(inp.run&&p.dashCd<=0){p.dashT=.2;p.dashCd=2;}}
    const wet=p.x>g.tide-6;
    let sp=250*(inMud(p)?.6:1)*(wet?.55:1)*(1-p.bag.length*.03);
    if(p.dashT>0){p.vx=p.fx*640;p.vy=p.fy*640;}
    else{const a=Math.min(1,dt*(p.stun>0?3:10));p.vx+=(mx*sp-p.vx)*a;p.vy+=(my*sp-p.vy)*a;}
    p.x=clamp(p.x+p.vx*dt,PR,CW-PR);p.y=clamp(p.y+p.vy*dt,PR,CH-PR);
    if(p.x+PR*.5>g.tide){ // a maré leva o personagem mar adentro, depois ele volta pro barco
      p.bag=[];snd('splash');
      float(g,p.x,p.y-50,['SOCORROOO!','ME AJUDAAA!','GLUB GLUB!','A MARÉ ME LEVOU!'][Math.floor(Math.random()*4)],'#7FE3FF');
      p.sw=2.2;p.swT=0;p.swy=p.y;p.dashT=0;
      if(typeof narrate==='function'&&!p.bot&&Math.random()<.5)narrate('Lá vai '+p.name+' com a maré!');}
    p.wet=false;
    if(inBoat(p)&&p.bag.length){const pts=bagPts(p);p.score+=pts;float(g,p.x,p.y-44,'+'+pts+' NO BARCO! 🛶','#7CFF6B');snd('boat');p.bag=[];}
  });
  // colisões jogador × jogador e raízes
  for(let i=0;i<g.ps.length;i++)for(let k=i+1;k<g.ps.length;k++){const p=g.ps[i],q=g.ps[k];if(p.sw>0||q.sw>0)continue;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
    if(d<2*PR&&d>0){const o=(2*PR-d)/2,nx=dx/d,ny=dy/d;p.x-=nx*o;p.y-=ny*o;q.x+=nx*o;q.y+=ny*o;}}
  const solid=o=>ROOTS.forEach(r=>{const dx=o.x-r.x,dy=o.y-r.y,d=Math.hypot(dx,dy),mn=r.r+(o.r||12);if(d<mn&&d>0){o.x=r.x+dx/d*mn;o.y=r.y+dy/d*mn;}});
  g.ps.forEach(p=>{if(p.sw>0)return;p.r=PR;solid(p);});
  // caranguejos
  for(let i=g.crabs.length-1;i>=0;i--){const c=g.crabs[i],T=TYPES[c.type];c.leg+=dt*12;c.em=Math.min(1,c.em+dt*2);
    c.flee=Math.max(0,c.flee-dt);c.tc-=dt;if(c.tc<=0){c.tc=.8+Math.random()*2.2;c.dir=Math.random()<.5?-1:1;c.ang=(Math.random()-.5)*.8;}
    let sp=T.sp*(c.flee>0?1.8:1),ax=c.dir*Math.cos(c.ang),ay=Math.sin(c.ang);
    let near=null,nd=1e9;g.ps.forEach(p=>{if(p.sw>0)return;const d=dist(p,c);if(d<nd){nd=d;near=p;}});
    const pulled=g.ps.some(p=>p.pull&&p.pull.c===c&&g.t-p.pull.t<1.3);
    if(near&&nd<(c.type==='d'?190:110)&&!pulled){const dx=c.x-near.x,dy=c.y-near.y,d=nd||1;ax=dx/d*.8+ax*.2;ay=dy/d*.8+ay*.2;sp*=c.type==='g'?1.1:1.5;}
    if(pulled)sp*=.15;
    if(c.em<1)sp*=c.em;
    c.vx=ax*sp;c.vy=ay*sp;c.x+=c.vx*dt;c.y+=c.vy*dt;
    if(c.x<BOAT.x+BOAT.w+30){c.x=BOAT.x+BOAT.w+30;c.dir=1;}
    if(c.y<20){c.y=20;c.ang=Math.abs(c.ang);}if(c.y>CH-20){c.y=CH-20;c.ang=-Math.abs(c.ang);}
    if(inMud(c)){c.x-=c.vx*dt*.35;c.y-=c.vy*dt*.35;}
    c.r=T.w*.5;solid(c);
    if(c.x>g.tide+10){g.crabs.splice(i,1);}
  }
  g.fl.forEach(f=>{f.t-=dt;f.y-=dt*34;});g.fl=g.fl.filter(f=>f.t>0);
}
function rank(g){return g.ps.slice().sort((a,b)=>b.score-a.score);}

// ---------- desenho ----------
// ---------- sprites pixel art (Kenney Tiny Town + Tiny Dungeon, CC0) ----------
const ATL=new Image();ATL.src='data:image/png;base64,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';
const SP={dirt:[[0,0],[16,0],[32,0],[48,0]],tree:[[48,48,16,32],[64,48,16,16]],bush:[112,0],bucket:[128,0],
  crab:{c:[0,16],d:[16,16],s:[32,16],g:[48,16]},ppl:[[0,32],[16,32],[48,32],[96,32],[112,32],[128,32],[144,32],[32,32],[64,32],[80,32]],boat:[0,48,40,64]};
function spr(sx,sy,x,y,sc,flip,sw,sh){sw=sw||16;sh=sh||16;const w=sw*sc,h=sh*sc;ctx.save();ctx.translate(Math.round(x),Math.round(y));if(flip)ctx.scale(-1,1);
  ctx.drawImage(ATL,sx,sy,sw,sh,-w/2,-h/2,w,h);ctx.restore();}
let BG=null;
function buildBG(){if(!ATL.complete||!ATL.naturalWidth||(window.SPR&&!SPR.all()))return null;const c=document.createElement('canvas');c.width=CW;c.height=CH;const b=c.getContext('2d');b.imageSmoothingEnabled=false;
  const T=48;let sd=7;const rnd=()=>{sd=(sd*9301+49297)%233280;return sd/233280;};
  for(let y=0;y<CH;y+=T)for(let x=0;x<CW;x+=T){const r=rnd(),d=SP.dirt[r<.88?0:r<.92?1:r<.96?2:3];b.drawImage(ATL,d[0],d[1],16,16,x,y,T,T);
    const cx_=x+T/2,cy_=y+T/2;if(MUD.some(m=>((cx_-m.x)/m.a)**2+((cy_-m.y)/m.b)**2<1)){b.fillStyle='rgba(58,34,14,.62)';b.fillRect(x,y,T,T);b.fillStyle='rgba(255,255,255,.10)';if(rnd()<.5)b.fillRect(x+12,y+12,9,3);}
    else{b.fillStyle='rgba(70,45,20,.42)';b.fillRect(x,y,T,T);}}
  HOLES.forEach(h=>{const x=Math.round(h.x/3)*3,y=Math.round(h.y/3)*3;b.fillStyle='#3a2512';b.fillRect(x-18,y-9,36,18);b.fillRect(x-12,y-12,24,24);b.fillStyle='#160d05';b.fillRect(x-12,y-6,24,12);b.fillRect(x-6,y-9,12,18);});
  // enfeites do mangue (biblioteca)
  if(window.SPR){const DEC=[['town',29,2.6],['plat',124,2.2],['plat',125,2.2],['town',17,2.6],['battle',94,2.4],['battle',112,2.4]];
    for(let i=0;i<70;i++){const x=40+rnd()*(CW-80),y=60+rnd()*(CH-100);
      if(MUD.some(m=>((x-m.x)/m.a)**2+((y-m.y)/m.b)**2<1.15)||HOLES.some(h=>Math.hypot(h.x-x,h.y-y)<60))continue;
      const d=DEC[Math.floor(rnd()*DEC.length)];SPR.draw(b,d[0],d[1],x,y,d[2],rnd()<.5);}}
  return c;}

function drawCrab(c,k){const sc=(c.type==='g'?4:3)*(c.em<1?.4+.6*c.em:1),a=SP.crab[c.type],bob=Math.sin(c.leg)>0?-3:0;
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(Math.round(c.x-7*sc),Math.round(c.y+5*sc),14*sc,3*sc);
  spr(a[0],a[1],c.x,c.y+bob,sc,c.dir<0);
  if(c.type==='d'&&Math.sin(c.leg*.5)>.3){ctx.fillStyle='#fff';ctx.fillRect(Math.round(c.x+20),Math.round(c.y-26),6,6);ctx.fillRect(Math.round(c.x-28),Math.round(c.y-10),4,4);}}
function render(g,dt,names){
  const top=54,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2;
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1b120a';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);
  ctx.save();ctx.beginPath();ctx.rect(0,0,CW,CH);ctx.clip();
  ctx.imageSmoothingEnabled=false;if(!BG)BG=buildBG();
  if(BG)ctx.drawImage(BG,0,0);else{ctx.fillStyle='#6e4b2a';ctx.fillRect(0,0,CW,CH);}
  // barco
  {const B=SP.boat,sc=4,cx_=BOAT.x+BOAT.w/2,cy_=BOAT.y+BOAT.h/2;ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(cx_-72,cy_-120,160,252);
   spr(B[0],B[1],cx_,cy_,sc,false,B[2],B[3]);spr(SP.bucket[0],SP.bucket[1],cx_,cy_-58,3);spr(SP.bucket[0],SP.bucket[1],cx_,cy_+62,3);
   ctx.fillStyle='#FFE7B0';ctx.font='16px Bungee, Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('BARCO',cx_,cy_+2);}
  // caranguejos
  g.crabs.forEach(c=>drawCrab(c,k));
  // raízes do mangue
  ROOTS.forEach((r,n)=>{ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(Math.round(r.x-30),Math.round(r.y+22),60,12);
    if(n%3===2)spr(SP.bush[0],SP.bush[1],r.x,r.y,5);else{const t=SP.tree[n%2];spr(t[0],t[1],r.x,r.y+24-t[3]*2.5,5,false,t[2],t[3]);}});
  // maré
  const tt=g.t,Q=12;
  for(let y=0;y<CH;y+=Q){const x=Math.round((g.tide+Math.sin(y*.025+tt*2)*12)/Q)*Q;
    ctx.fillStyle='#2a7aa0';ctx.fillRect(x,y,CW+60-x,Q);ctx.fillStyle='#e8f6ff';ctx.fillRect(x-Q,y,Q,Q);ctx.fillStyle='#7fd0f0';ctx.fillRect(x,y,Q,Q);
    if(((y/Q)+Math.floor(tt*3))%5===0){ctx.fillStyle='#4aa0c8';ctx.fillRect(x+Q*3+((y*7)%60),y+4,Q*2,4);}}
  // jogadores
  g.ps.forEach(p=>{
    if(p.sw>0){const P=SP.ppl[g.ps.indexOf(p)%SP.ppl.length],a=p.swT*7;
      ctx.fillStyle='#e8f6ff';for(let s=0;s<6;s++){const an=a*.6+s*1.05;ctx.fillRect(Math.round(p.x+Math.cos(an)*30)-4,Math.round(p.y+12+Math.sin(an)*9)-4,8,8);}
      ctx.save();ctx.beginPath();ctx.rect(p.x-60,p.y-80,120,92);ctx.clip();ctx.translate(Math.round(p.x),Math.round(p.y-6));ctx.rotate(a);spr(P[0],P[1],0,0,3.5,false);ctx.restore();
      ctx.fillStyle='#7fd0f0';ctx.fillRect(Math.round(p.x)-36,Math.round(p.y)+10,72,6);
      ctx.save();ctx.translate(Math.round(p.x+26),Math.round(p.y-44));ctx.rotate(Math.sin(p.swT*9)*.5);ctx.fillStyle='#FFD7B0';ctx.fillRect(-4,-14,8,22);ctx.restore();
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 17px Inter';const nm=(names&&names[p.id])||p.name;ctx.fillStyle='rgba(0,0,0,.55)';const tw=ctx.measureText(nm).width+12;ctx.fillRect(p.x-tw/2,p.y-PR-50,tw,21);ctx.fillStyle='#fff';ctx.fillText(nm,p.x,p.y-PR-39);
      return;}
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(p.x+4,p.y+8,PR,PR*.7,0,0,7);ctx.fill();
    if(p.dashT>0){ctx.fillStyle=p.col+'55';ctx.beginPath();ctx.arc(p.x-p.fx*22,p.y-p.fy*22,PR*.9,0,7);ctx.fill();}
    ctx.strokeStyle=p.col;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(p.x,p.y+20,PR,PR*.45,0,0,7);ctx.stroke();
    {const P=SP.ppl[g.ps.indexOf(p)%SP.ppl.length],bob=(Math.hypot(p.vx,p.vy)>20&&Math.sin(tt*14)>0)?-3:0;spr(P[0],P[1],p.x,p.y-4+bob,3.5,p.fx<0);}
    // balaio
    const bx=p.x-(p.fx<0?-1:1)*(PR+6),by=p.y+8;spr(SP.bucket[0],SP.bucket[1],bx,by,2);
    if(p.bag.length){const ct=SP.crab[p.bag.includes('d')?'d':'c'];spr(ct[0],ct[1],bx,by-10,1.5);}
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='800 17px Inter';const nm=(names&&names[p.id])||p.name;ctx.fillStyle='rgba(0,0,0,.55)';const tw=ctx.measureText(nm).width+12;ctx.fillRect(p.x-tw/2,p.y-PR-34,tw,21);ctx.fillStyle='#fff';ctx.fillText(nm,p.x,p.y-PR-23);
    ctx.font='900 15px Inter';ctx.fillStyle=p.bag.length>=BAG?'#FFD43B':'#fff';ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,.7)';ctx.strokeText(p.bag.length+'/'+BAG,p.x,p.y+PR+18);ctx.fillText(p.bag.length+'/'+BAG,p.x,p.y+PR+18);
    if(p.stun>0){ctx.font='18px serif';for(let s=0;s<3;s++){const a=tt*6+s*2.1;ctx.fillText('⭐',p.x+Math.cos(a)*20,p.y-PR-4+Math.sin(a)*6);}}
  });
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.5,0,1);ctx.font='900 24px Inter';ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(f.txt,f.x,f.y);ctx.fillStyle=f.col;ctx.fillText(f.txt,f.x,f.y);ctx.globalAlpha=1;});
  ctx.restore();
  // placar (tela)
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const left=Math.max(0,Math.ceil(TIME-g.t));ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(SW/2-70,6,140,40);ctx.font='22px Bungee, Inter';ctx.fillStyle=left<=10?'#FF5A5A':'#fff';
  ctx.fillText(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),SW/2,27);
  const R=rank(g);ctx.textAlign='left';ctx.font='800 14px Inter';
  R.forEach((p,i)=>{const y=12+i*22,nm=((names&&names[p.id])||p.name).slice(0,10);ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(56,y,150,20);ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(68,y+10,6,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(nm,80,y+11);ctx.textAlign='right';ctx.fillText(p.score,200,y+11);ctx.textAlign='left';});
  if(TIME-g.t<35&&TIME-g.t>31&&g.ph==='play'){ctx.textAlign='center';ctx.font='26px Bungee, Inter';ctx.fillStyle='#7FE3FF';ctx.fillText('🌊 A MARÉ ESTÁ SUBINDO!',SW/2,SH*.22);}
}
function cx(g){const pl={},left=Math.max(0,Math.ceil(TIME-g.t));
  g.ps.forEach(p=>{if(!p.bot)pl[p.id]={l:'🧺'+p.bag.length+'/'+BAG+' · '+p.score+' pts',c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ph==='end'?'Fim! '+(rank(g)[0]?rank(g)[0].name+' venceu':''):(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))};}
window.Crab={ATL,SP,spr,create,step,render,rank,cx,BTNS:[{l:'PEGAR',c:'#FF8A3D'},{l:'EMPURRAR',c:'#7FE3FF',cd:1},{l:'CORRER',c:'#B98CFF',cd:2}],TIME};
})();
