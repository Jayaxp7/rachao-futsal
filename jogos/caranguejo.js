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
  g.ps.forEach(q=>{if(q===p)return;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1;if(d>PR*2+34)return;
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
    if(wet&&!p.wet&&p.bag.length)dropBag(g,p,'water');p.wet=wet;
    if(inBoat(p)&&p.bag.length){const pts=bagPts(p);p.score+=pts;float(g,p.x,p.y-44,'+'+pts+' NO BARCO! 🛶','#7CFF6B');snd('boat');p.bag=[];}
  });
  // colisões jogador × jogador e raízes
  for(let i=0;i<g.ps.length;i++)for(let k=i+1;k<g.ps.length;k++){const p=g.ps[i],q=g.ps[k],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
    if(d<2*PR&&d>0){const o=(2*PR-d)/2,nx=dx/d,ny=dy/d;p.x-=nx*o;p.y-=ny*o;q.x+=nx*o;q.y+=ny*o;}}
  const solid=o=>ROOTS.forEach(r=>{const dx=o.x-r.x,dy=o.y-r.y,d=Math.hypot(dx,dy),mn=r.r+(o.r||12);if(d<mn&&d>0){o.x=r.x+dx/d*mn;o.y=r.y+dy/d*mn;}});
  g.ps.forEach(p=>{p.r=PR;solid(p);});
  // caranguejos
  for(let i=g.crabs.length-1;i>=0;i--){const c=g.crabs[i],T=TYPES[c.type];c.leg+=dt*12;c.em=Math.min(1,c.em+dt*2);
    c.flee=Math.max(0,c.flee-dt);c.tc-=dt;if(c.tc<=0){c.tc=.8+Math.random()*2.2;c.dir=Math.random()<.5?-1:1;c.ang=(Math.random()-.5)*.8;}
    let sp=T.sp*(c.flee>0?1.8:1),ax=c.dir*Math.cos(c.ang),ay=Math.sin(c.ang);
    let near=null,nd=1e9;g.ps.forEach(p=>{const d=dist(p,c);if(d<nd){nd=d;near=p;}});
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
function drawCrab(c,k){const T=TYPES[c.type],w=T.w,h=T.h,lg=Math.sin(c.leg)*3;
  ctx.save();ctx.translate(c.x,c.y);ctx.scale(c.em<1?.4+.6*c.em:1,c.em<1?.4+.6*c.em:1);
  ctx.strokeStyle=T.dark;ctx.lineWidth=2.4;ctx.lineCap='round';
  for(let s=-1;s<=1;s+=2)for(let l=0;l<3;l++){const ly=-h*.15+l*h*.28,ph=(l%2?lg:-lg);ctx.beginPath();ctx.moveTo(s*w*.38,ly);ctx.lineTo(s*(w*.62),ly+ph*.6+3);ctx.lineTo(s*(w*.72),ly+6+ph);ctx.stroke();}
  ctx.fillStyle=T.col;ctx.strokeStyle=T.dark;ctx.lineWidth=2;
  for(let s=-1;s<=1;s+=2){ctx.beginPath();ctx.moveTo(s*w*.3,-h*.35);ctx.lineTo(s*w*.5,-h*.85);ctx.stroke();ctx.beginPath();ctx.arc(s*w*.52,-h*.95,c.type==='g'?7:4.5,0,7);ctx.fill();ctx.stroke();}
  ctx.beginPath();ctx.ellipse(0,0,w*.5,h*.5,0,0,7);ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff';for(let s=-1;s<=1;s+=2){ctx.beginPath();ctx.arc(s*w*.16,-h*.45,2.6,0,7);ctx.fill();}
  ctx.fillStyle='#111';for(let s=-1;s<=1;s+=2){ctx.beginPath();ctx.arc(s*w*.16,-h*.47,1.3,0,7);ctx.fill();}
  if(c.type==='d'){ctx.globalAlpha=.6+.4*Math.sin(c.leg*.5);ctx.fillStyle='#fff';ctx.font='12px serif';ctx.fillText('✨',w*.5,-h*.6);ctx.globalAlpha=1;}
  ctx.restore();}
function render(g,dt,names){
  const top=54,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2;
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1b120a';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);
  ctx.save();ctx.beginPath();ctx.rect(0,0,CW,CH);ctx.clip();
  ctx.fillStyle='#6e4b2a';ctx.fillRect(0,0,CW,CH);
  SPOTS.forEach(([x,y,r,a])=>{ctx.fillStyle=a<.5?'rgba(60,38,18,.35)':'rgba(140,100,60,.18)';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();});
  MUD.forEach(m=>{ctx.fillStyle='#4a301a';ctx.beginPath();ctx.ellipse(m.x,m.y,m.a,m.b,0,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.08)';ctx.beginPath();ctx.ellipse(m.x-m.a*.3,m.y-m.b*.35,m.a*.35,m.b*.18,0,0,7);ctx.fill();});
  HOLES.forEach(h=>{ctx.fillStyle='#3a2512';ctx.beginPath();ctx.ellipse(h.x,h.y,17,11,0,0,7);ctx.fill();ctx.fillStyle='#160d05';ctx.beginPath();ctx.ellipse(h.x,h.y+1,11,6.5,0,0,7);ctx.fill();});
  // barco
  ctx.save();ctx.translate(BOAT.x+BOAT.w/2,BOAT.y+BOAT.h/2);
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(6,8,BOAT.w*.5,BOAT.h*.5,0,0,7);ctx.fill();
  ctx.fillStyle='#a8692f';ctx.beginPath();ctx.ellipse(0,0,BOAT.w*.48,BOAT.h*.5,0,0,7);ctx.fill();ctx.strokeStyle='#5c3712';ctx.lineWidth=5;ctx.stroke();
  ctx.fillStyle='#7a4a1e';ctx.beginPath();ctx.ellipse(0,0,BOAT.w*.36,BOAT.h*.42,0,0,7);ctx.fill();
  ctx.strokeStyle='#5c3712';ctx.lineWidth=4;[-50,0,50].forEach(y=>{ctx.beginPath();ctx.moveTo(-BOAT.w*.34,y);ctx.lineTo(BOAT.w*.34,y);ctx.stroke();});
  ctx.rotate(-Math.PI/2);ctx.fillStyle='#FFE7B0';ctx.font='900 22px Bungee, Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('BARCO',0,0);ctx.restore();
  // caranguejos
  g.crabs.forEach(c=>drawCrab(c,k));
  // raízes do mangue
  ROOTS.forEach(r=>{ctx.strokeStyle='#3b2410';ctx.lineWidth=7;ctx.lineCap='round';
    for(let a=0;a<6;a++){const an=a*Math.PI/3+.3;ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.quadraticCurveTo(r.x+Math.cos(an)*r.r*.6,r.y+Math.sin(an)*r.r*.6-14,r.x+Math.cos(an)*r.r*1.25,r.y+Math.sin(an)*r.r*1.25);ctx.stroke();}
    ctx.fillStyle='#4f3217';ctx.beginPath();ctx.arc(r.x,r.y,13,0,7);ctx.fill();
    ctx.fillStyle='rgba(46,120,52,.85)';for(let a=0;a<5;a++){const an=a*1.26;ctx.beginPath();ctx.ellipse(r.x+Math.cos(an)*10,r.y+Math.sin(an)*10-6,12,7,an,0,7);ctx.fill();}});
  // maré
  const tt=g.t;ctx.fillStyle='rgba(38,112,150,.88)';ctx.beginPath();ctx.moveTo(CW+50,-10);
  for(let y=-10;y<=CH+10;y+=20)ctx.lineTo(g.tide+Math.sin(y*.025+tt*2)*12,y);ctx.lineTo(CW+50,CH+10);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=4;ctx.beginPath();for(let y=-10;y<=CH+10;y+=20){const x=g.tide+Math.sin(y*.025+tt*2)*12;y<0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.stroke();
  // jogadores
  g.ps.forEach(p=>{
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(p.x+4,p.y+8,PR,PR*.7,0,0,7);ctx.fill();
    if(p.dashT>0){ctx.fillStyle=p.col+'55';ctx.beginPath();ctx.arc(p.x-p.fx*22,p.y-p.fy*22,PR*.9,0,7);ctx.fill();}
    ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,PR,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(p.x+p.fx*(PR-7),p.y+p.fy*(PR-7),6,0,7);ctx.fill();
    // balaio
    const bx=p.x-p.fx*(PR+4),by=p.y-p.fy*(PR+4);ctx.fillStyle='#c79a4a';ctx.strokeStyle='#6b4a18';ctx.lineWidth=2;ctx.beginPath();ctx.arc(bx,by,11,0,7);ctx.fill();ctx.stroke();
    if(p.bag.length){ctx.fillStyle=p.bag.includes('d')?'#FFD43B':'#E8552B';ctx.beginPath();ctx.arc(bx,by,6,0,7);ctx.fill();}
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='800 17px Inter';const nm=(names&&names[p.id])||p.name;ctx.fillStyle='rgba(0,0,0,.55)';const tw=ctx.measureText(nm).width+12;ctx.fillRect(p.x-tw/2,p.y-PR-34,tw,21);ctx.fillStyle='#fff';ctx.fillText(nm,p.x,p.y-PR-23);
    ctx.font='900 15px Inter';ctx.fillStyle=p.bag.length>=BAG?'#FFD43B':'#fff';ctx.fillText(p.bag.length+'/'+BAG,p.x,p.y+1);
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
window.Crab={create,step,render,rank,cx,BTNS:[{l:'PEGAR',c:'#FF8A3D'},{l:'EMPURRAR',c:'#7FE3FF',cd:1},{l:'CORRER',c:'#B98CFF',cd:2}],TIME};
})();
