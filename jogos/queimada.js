// ===== Queimada =====
// Jogo de TV em dois times (até 8). Bola acertou o adversário sem quicar → QUEIMOU, vai pro cemitério (atrás do time rival).
// Do cemitério ainda dá pra queimar: queimou alguém, volta pra quadra. AÇÃO sem bola = tentar pegar no ar; PULAR = desviar.
// Time sem ninguém vivo perde a rodada. Melhor de 3. Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, sWhistle, AC.
'use strict';
(function(){
const CW=1600,CH=900,WINR=2,RT=120,MAXR=5,Y0=280,Y1=820,MX=800,X0=150,X1=1450,GX0=30,GX1=1570;
const TC=['#FFD43B','#4DA3FF'],TN=['AMARELO','AZUL'];
const d2=(a,b,c,d)=>Math.hypot(a-c,b-d);
function zone(p){if(p.dead)return p.team===0?[X1+24,GX1-10]:[GX0+10,X0-24];return p.team===0?[X0+10,MX-26]:[MX+26,X1-10];}
function inZone(p,x){const z=zone(p);return x>=z[0]-6&&x<=z[1]+6;}

function create(players){const g={t:0,cd:3.2,ph:'play',phT:0,rw:[0,0],round:1,rt:0,fl:[],fx:[],st:0,
  ball:{x:MX,y:550,z:0,vx:0,vy:0,vz:0,hold:-1,live:false,team:0,by:-1,tid:0,age:0},
  ps:players.slice(0,8).map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,ix:i,team:i%2,col:TC[i%2],x:400,y:550,dead:false,jump:0,jcd:0,catchT:0,ccd:0,face:1,hT:0,sw:0,lp:null,lr:null,lj:null,ai:{t:0,tx:0,ty:0,w:0,dec:-1}}))};
  newRound(g);return g;}
function newRound(g){[0,1].forEach(t=>{const m=g.ps.filter(p=>p.team===t);m.forEach((p,k)=>{p.dead=false;p.jump=p.catchT=0;
    p.x=t===0?320+(k%2)*230:1280-(k%2)*230;p.y=Y0+(k+1)*(Y1-Y0)/(m.length+1);p.face=t===0?1:-1;p.ai.t=0;});});
  const b=g.ball;Object.assign(b,{vx:0,vy:0,vz:0,z:0,live:false,hold:-1});g.rt=0;g.st=0;g.ph='play';
  const al=g.ps.filter(p=>p.team===(g.round%2?0:1));give(g,al[Math.floor(Math.random()*al.length)]||g.ps[0]);}
function give(g,p){const b=g.ball;b.hold=p.ix;b.live=false;b.vx=b.vy=b.vz=0;p.hT=0;p.ai.t=.9+Math.random()*.9;g.st=0;}
function alive(g,t){return g.ps.filter(p=>p.team===t&&!p.dead);}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.4});}
function say(t){if(typeof narrate==='function')narrate(t);}
function throwBall(g,p,ang,pw){const b=g.ball,sp=650+pw*650;b.hold=-1;b.live=true;b.team=p.team;b.by=p.ix;b.tid++;b.age=0;
  b.x=p.x+Math.cos(ang)*18;b.y=p.y-4+Math.sin(ang)*18;b.z=22;b.vx=Math.cos(ang)*sp;b.vy=Math.sin(ang)*sp;b.vz=40+(1-pw)*80;p.sw=.22;p.face=Math.cos(ang)>=0?1:-1;snd('throw');}
function autoAng(g,p){const en=alive(g,1-p.team);if(!en.length)return p.team===0?0:Math.PI;
  const q=en.slice().sort((a,c)=>d2(p.x,p.y,a.x,a.y)-d2(p.x,p.y,c.x,c.y))[0];return Math.atan2(q.y-p.y,q.x-p.x);}
function burn(g,p,th){const b=g.ball;p.dead=true;p.jump=0;p.catchT=0;float(g,p.x,p.y-70,'QUEIMOU!','#FF6A6A');snd('burn');
  for(let i=0;i<10;i++)g.fx.push({x:p.x,y:p.y-10,vx:(Math.random()-.5)*260,vy:-Math.random()*240,t:.7,c:'#fff'});
  const z=zone(p);p.x=(z[0]+z[1])/2;
  b.vx*=-.25;b.vy*=-.25;b.vz=160;b.live=false;
  if(th&&th.dead){th.dead=false;const z2=zone(th);th.x=th.team===0?z2[1]-120:z2[0]+120;float(g,th.x,th.y-70,'VOLTOU!','#7CFF6B');snd('rev');}
  say(Math.random()<.5?'Queimou!':'Queimado!');
  if(!alive(g,p.team).length)endRound(g,1-p.team);}
function endRound(g,w){g.ph='rend';g.phT=0;g.rwin=w;if(w>=0)g.rw[w]++;if(typeof sWhistle==='function')sWhistle(2);
  say(w<0?'Empate na rodada':'Ponto do time '+TN[w].toLowerCase());}

function step(g,dt,inputs){g.t+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);g.fx=g.fx.filter(f=>(f.t-=dt)>0);g.fx.forEach(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=400*dt;});
  if(g.ph==='end')return;
  const IN=p=>{const c=!p.bot&&inputs&&inputs[p.id];const j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)?c.b:[],B=i=>Array.isArray(b[i])?b[i]:[0,0,0,9999,9999];
    const a=B(0),r=B(1);const o={jx:clamp((+j[0]||0)/100,-1,1),jy:clamp((+j[1]||0)/100,-1,1),press:false,rel:false,ms:+a[2]||0,jump:false};
    if(p.lp==null){p.lp=a[0]|0;p.lr=a[1]|0;p.lj=r[0]|0;}
    if((a[0]|0)>p.lp){p.lp=a[0]|0;o.press=true;}if((a[1]|0)>p.lr){p.lr=a[1]|0;o.rel=true;}if((r[0]|0)>p.lj){p.lj=r[0]|0;o.jump=true;}return o;};
  const ins=g.ps.map(p=>p.bot?null:IN(p));
  if(g.cd>0){g.cd-=dt;if(g.cd<=0)say('Valendo!');return;}
  if(g.ph==='rend'){g.phT+=dt;if(g.phT>2.8){if(g.rw[0]>=WINR||g.rw[1]>=WINR||g.round>=MAXR){g.ph='end';say(g.rw[0]===g.rw[1]?'Empate!':'Time '+TN[g.rw[0]>g.rw[1]?0:1].toLowerCase()+' venceu!');}
      else{g.round++;newRound(g);g.cd=2.2;}}return;}
  g.rt+=dt;const b=g.ball;b.age+=dt;
  g.ps.forEach(p=>{p.jump=Math.max(0,p.jump-dt);p.jcd=Math.max(0,p.jcd-dt);p.catchT=Math.max(0,p.catchT-dt);p.ccd=Math.max(0,p.ccd-dt);p.sw=Math.max(0,p.sw-dt);
    p.jz=p.jump>0?Math.sin(Math.PI*(1-p.jump/.5))*44:0;});
  const holder=b.hold>=0?g.ps[b.hold]:null;
  // ---- movimento e ações
  g.ps.forEach(p=>{let vx=0,vy=0,spd=p.dead?230:290;const z=zone(p);
    if(!p.bot){const i=ins[p.ix];vx=i.jx;vy=i.jy;p.aj=Math.hypot(i.jx,i.jy)>.35?Math.atan2(i.jy,i.jx):null;
      if(holder===p){p.hT+=dt;if(i.rel&&p.hT>.15){const m=Math.hypot(i.jx,i.jy);throwBall(g,p,m>.35?Math.atan2(i.jy,i.jx):autoAng(g,p),clamp(i.ms/900,.3,1));}
        else if(p.hT>7)throwBall(g,p,autoAng(g,p),.7);}
      else if(i.press&&p.ccd<=0){p.catchT=.35;p.ccd=.7;}
      if(i.jump&&p.jcd<=0&&!p.dead){p.jump=.5;p.jcd=1.1;snd('jump');}}
    else{const A=p.ai;
      if(holder===p){p.hT+=dt;A.t-=dt;const fx=p.dead?(p.team===0?z[0]:z[1]):(p.team===0?z[1]-40:z[0]+40);vx=(fx-p.x)/80;vy=0;
        if(A.t<=0){const en=alive(g,1-p.team);if(en.length){const q=en[Math.floor(Math.random()*en.length)],D=d2(p.x,p.y,q.x,q.y),e=(Math.random()-.5)*(40+D*.07);
            const pw=.6+Math.random()*.4,tt=D/(650+pw*650);throwBall(g,p,Math.atan2(q.y+e-p.y,q.x+e*.3-p.x),pw);void tt;}else throwBall(g,p,autoAng(g,p),.6);}}
      else if(b.live&&b.team!==p.team&&!p.dead&&d2(b.x,b.y,p.x,p.y)<130&&(p.x-b.x)*b.vx+(p.y-b.y)*b.vy>0){
        if(A.dec!==b.tid){A.dec=b.tid;const r=Math.random();if(r<.3&&p.jcd<=0){p.jump=.5;p.jcd=1.1;}else if(r<.45){p.catchT=.35;p.ccd=.7;}A.dg=Math.random()<.5?1:-1;}
        const m=Math.hypot(b.vx,b.vy)||1;vx=-b.vy/m*A.dg;vy=b.vx/m*A.dg;}
      else if(!b.live&&b.hold<0&&inZone(p,b.x)&&g.ps.filter(q=>q.bot&&inZone(q,b.x)&&q.dead===p.dead&&q.team===p.team).sort((a,c)=>d2(a.x,a.y,b.x,b.y)-d2(c.x,c.y,b.x,b.y))[0]===p){vx=b.x-p.x;vy=b.y-p.y;const m=Math.hypot(vx,vy);if(m>4){vx/=m;vy/=m;}}
      else{A.w-=dt;if(A.w<=0){A.w=1.2+Math.random()*2;A.tx=z[0]+Math.random()*(z[1]-z[0]);A.ty=Y0+20+Math.random()*(Y1-Y0-40);
          if(holder&&holder.team===p.team&&!p.dead)A.tx=p.team===0?z[0]+Math.random()*200:z[1]-Math.random()*200;}
        vx=A.tx-p.x;vy=A.ty-p.y;const m=Math.hypot(vx,vy);if(m>10){vx/=m*1.8;vy/=m*1.8;}else vx=vy=0;}}
    const m=Math.hypot(vx,vy);if(m>1){vx/=m;vy/=m;}
    p.x=clamp(p.x+vx*spd*dt,z[0],z[1]);p.y=clamp(p.y+vy*spd*dt,Y0,Y1);
    if(Math.abs(vx)>.1)p.face=vx>0?1:-1;else if(holder===p)p.face=p.team===0?(p.dead?-1:1):(p.dead?1:-1);p.mv=m>.1;});
  // ---- bola
  if(b.hold>=0){const p=g.ps[b.hold];b.x=p.x+p.face*16;b.y=p.y-2;b.z=18+(p.jz||0);}
  else{b.x+=b.vx*dt;b.y+=b.vy*dt;b.vz-=(b.live?160:900)*dt;b.z+=b.vz*dt;
    if(b.z<=0){b.z=0;if(b.live){b.live=false;snd('bounce');}b.vz=Math.abs(b.vz)>90?-b.vz*.4:0;}
    const fr=b.z>0?.15:1.6;b.vx*=Math.exp(-fr*dt);b.vy*=Math.exp(-fr*dt);
    if(b.x<GX0||b.x>GX1){b.vx*=-.5;b.x=clamp(b.x,GX0,GX1);b.live=false;}if(b.y<Y0-10||b.y>Y1+10){b.vy*=-.5;b.y=clamp(b.y,Y0-10,Y1+10);b.live=false;}
    if(b.live){for(const p of g.ps){if(p.dead||p.team===b.team)continue;if(d2(p.x,p.y-12,b.x,b.y)>32||b.z>60)continue;if(p.jz>16)continue;
        if(p.catchT>0){give(g,p);float(g,p.x,p.y-70,'PEGOU!','#7CFF6B');snd('catch');say('Pegou!');}else burn(g,p,g.ps[b.by]);break;}}
    if(b.hold<0&&g.ph==='play'){for(const p of g.ps){if(b.z>26||!inZone(p,p.x))continue;if(b.live&&(p.team!==b.team||(p.ix===b.by&&b.age<.5)))continue;
        if(d2(p.x,p.y,b.x,b.y)<30){give(g,p);snd('catch');break;}}}
    if(b.hold<0&&!b.live&&Math.hypot(b.vx,b.vy)<25){g.st+=dt;if(g.st>2.4){let c=g.ps.filter(p=>inZone(p,b.x));if(!c.length)c=alive(g,b.x<MX?0:1);if(!c.length)c=g.ps;
        give(g,c.sort((a,q)=>d2(a.x,a.y,b.x,b.y)-d2(q.x,q.y,b.x,b.y))[0]);}}else g.st=0;}
  if(g.ph==='play'&&g.rt>=RT){const a=alive(g,0).length,c=alive(g,1).length;endRound(g,a===c?-1:a>c?0:1);}
}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='throw')noise(t,.14,'bandpass',1300,1.5,.06,.02);
  else if(k==='burn'){tone(t,.1,'square',300,120,.14);noise(t,.15,'lowpass',700,.8,.18,.002);}
  else if(k==='bounce')tone(t,.06,'sine',180,90,.14);
  else if(k==='catch')tone(t,.07,'sine',320,220,.16);
  else if(k==='jump')tone(t,.12,'square',400,800,.05);
  else if(k==='rev')[523,659,784].forEach((f,i)=>tone(t+i*.07,.1,'triangle',f,0,.08));}

// ---------- desenho (pixel art) ----------
function render(g,dt,names){
  const top=6,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,nm=names||{},C=window.Crab;
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,10));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1a1410';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  // muro da escola (tijolo) e árvores
  R(0,0,CW,250,'#b0563a');for(let y=0;y<250;y+=20)for(let x=(y/20)%2?-30:0;x<CW;x+=60){R(x,y,58,18,y%40?'#c4643f':'#b85c3a');}
  R(0,150,CW,100,'#e8e0c8');R(0,150,CW,8,'#c8bfa4');ctx.font='34px Bungee, Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#2a5a9a';ctx.fillText('E.M. RACHÃO · RECREIO',CW/2,205);
  if(window.SPR)[90,330,1270,1510].forEach((x,i)=>SPR.draw(ctx,'town',[3,15][i%2],x,215,4));
  R(0,250,CW,CH-250,'#3a6a4a');
  // quadra
  R(X0-12,Y0-12,X1-X0+24,Y1-Y0+24,'#2f7a8a');R(X0,Y0,X1-X0,Y1-Y0,'#3a8c9c');
  for(let i=0;i<120;i++){const x=X0+(i*733)%(X1-X0),y=Y0+((i*397)%(Y1-Y0));R(x,y,3,3,'#348292');}
  ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=6;ctx.strokeRect(X0,Y0,X1-X0,Y1-Y0);R(MX-3,Y0,6,Y1-Y0,'#fff');
  ctx.beginPath();ctx.arc(MX,(Y0+Y1)/2,70,0,Math.PI*2);ctx.stroke();
  // cemitérios
  [[GX0,X0-12,1],[X1+12,GX1,0]].forEach(([a,c,t])=>{R(a,Y0-12,c-a,Y1-Y0+24,'#5a5048');for(let i=0;i<30;i++)R(a+((i*37)%(c-a-6)),Y0+((i*113)%(Y1-Y0)),4,4,'#4a4038');
    ctx.save();ctx.translate((a+c)/2,(Y0+Y1)/2);ctx.rotate(-Math.PI/2);ctx.font='22px Bungee, Inter';ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillText('CEMITÉRIO',0,0);ctx.restore();
    for(const y of [Y0+60,Y1-60]){const x=(a+c)/2;R(x-3,y-14,6,28,'#9a9088');R(x-10,y-6,20,6,'#9a9088');}
    R(a,Y0-12,c-a,5,TC[t]);});
  // jogadores
  const b=g.ball;g.ps.slice().sort((a,c)=>a.y-c.y).forEach(p=>{const x=p.x,y=p.y,jz=p.jz||0;
    ctx.globalAlpha=p.dead?.72:1;
    R(x-16+jz*.15,y+20,32-jz*.3,8,'rgba(0,0,0,.28)');ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y+24),20,7,0,0,Math.PI*2);ctx.fill();
    if(C&&C.SP&&C.SP.ppl){const P=C.SP.ppl[p.ix%C.SP.ppl.length],bob=p.mv&&Math.sin(g.t*14+p.ix)>0?-3:0;C.spr(P[0],P[1],x,y-jz+bob,3.4,p.face<0);}
    if(p.dead){R(x-6,y-jz-44,12,4,'#ddd');}
    if(p.catchT>0){ctx.strokeStyle='rgba(124,255,107,.9)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y-14-jz,34,0,Math.PI*2);ctx.stroke();}
    ctx.globalAlpha=1;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 15px Inter';const tw=ctx.measureText(p._nm).width+12;R(x-tw/2,y-60-jz,tw,20,'rgba(0,0,0,.6)');ctx.fillStyle=p.col;ctx.fillText((p.dead?'💀':'')+p._nm,x,y-50-jz);
    // mira de quem tem a bola (humano)
    if(b.hold===p.ix&&!p.bot){const a=p.aj!=null?p.aj:autoAng(g,p);for(let s=1;s<6;s++)R(x+Math.cos(a)*(24+s*22)-3,y-4+Math.sin(a)*(24+s*22)-3,6,6,'rgba(255,255,255,'+(.8-s*.12)+')');}});
  // bola (vermelha de borracha)
  R(b.x-12,b.y+8,24,7,'rgba(0,0,0,.3)');const by=b.y-b.z;R(b.x-10,by-14,20,28,'#d6303a');R(b.x-14,by-10,28,20,'#d6303a');R(b.x-8,by-10,7,5,'#ff8a8a');R(b.x+3,by+5,8,5,'#a01c26');
  if(b.live){R(b.x-b.vx*.03-4,by-b.vy*.03-4,8,8,'rgba(255,255,255,.35)');}
  g.fx.forEach(f=>{ctx.globalAlpha=clamp(f.t/.7,0,1);R(f.x-4,f.y-4,8,8,f.c);ctx.globalAlpha=1;});
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);ctx.textAlign='center';ctx.font='42px Bungee, Inter';ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.65)';const y=f.y-(1.4-f.t)*30;ctx.strokeText(f.txt,f.x,y);ctx.fillStyle=f.col;ctx.fillText(f.txt,f.x,y);ctx.globalAlpha=1;});
  // placar
  ctx.textBaseline='middle';R(CW/2-300,8,600,50,'rgba(0,0,0,.7)');ctx.textAlign='center';ctx.font='26px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText('×',CW/2,33);
  [0,1].forEach(t=>{const d=t?1:-1,al=alive(g,t).length,tot=g.ps.filter(p=>p.team===t).length;ctx.fillStyle=TC[t];ctx.font='18px Bungee, Inter';ctx.textAlign=t?'left':'right';
    ctx.fillText(TN[t]+' '+al+'/'+tot,CW/2+d*36,33);
    for(let r=0;r<WINR;r++){const cx_=CW/2+d*(250-r*22);ctx.fillStyle=r<g.rw[t]?TC[t]:'rgba(255,255,255,.2)';ctx.beginPath();ctx.arc(cx_,33,8,0,Math.PI*2);ctx.fill();}});
  const left=Math.max(0,Math.ceil(RT-g.rt));ctx.textAlign='center';ctx.font='16px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText('RODADA '+g.round+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),CW/2,74);
  if(g.ph==='play'&&g.cd<=0&&g.t<12){ctx.font='20px Bungee, Inter';const m='AÇÃO: SEGURA E SOLTA PRA JOGAR · SEM BOLA, AÇÃO PEGA · PULAR DESVIA';ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(m,CW/2+2,CH-40+2);ctx.fillStyle='#fff';ctx.fillText(m,CW/2,CH-40);}
  if(g.cd>0){const n=Math.ceil(g.cd);ctx.font='120px Bungee, Inter';ctx.lineWidth=12;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(String(n),CW/2,CH/2);ctx.fillStyle='#FFD43B';ctx.fillText(String(n),CW/2,CH/2);
    ctx.font='30px Bungee, Inter';ctx.fillStyle='#fff';const m='RODADA '+g.round;ctx.strokeText(m,CW/2,CH/2+100);ctx.fillText(m,CW/2,CH/2+100);}
  if(g.ph==='rend'){R(0,CH/2-70,CW,140,'rgba(0,0,0,.6)');ctx.font='56px Bungee, Inter';ctx.fillStyle=g.rwin<0?'#fff':TC[g.rwin];ctx.fillText(g.rwin<0?'EMPATE NA RODADA':'PONTO DO '+TN[g.rwin]+'!',CW/2,CH/2);}
  if(g.ph==='end'){R(0,0,CW,CH,'rgba(0,0,0,.55)');const w=g.rw[0]===g.rw[1]?-1:g.rw[0]>g.rw[1]?0:1;ctx.font='64px Bungee, Inter';ctx.fillStyle=w<0?'#fff':TC[w];ctx.fillText(w<0?'EMPATE!':'TIME '+TN[w]+' VENCEU!',CW/2,CH/2-20);
    ctx.font='34px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(g.rw[0]+' x '+g.rw[1]+' em rodadas',CW/2,CH/2+50);}
}
function rank(g){const mates=p=>g.ps.filter(q=>q.team===p.team&&q!==p).map(q=>q._nm||q.name).join(', ');
  return g.ps.slice().sort((a,c)=>g.rw[c.team]-g.rw[a.team]||a.ix-c.ix).map(p=>Object.assign(p,{score:g.rw[p.team],tn:TN[p.team],mate:mates(p)}));}
function cx(g){const pl={},left=Math.max(0,Math.ceil(RT-g.rt));
  g.ps.forEach(p=>{if(p.bot)return;let r;if(g.ball.hold===p.ix)r='🎯 segura AÇÃO e solta pra queimar';else if(p.dead)r='💀 cemitério: queime alguém pra voltar';else r='🏃 AÇÃO pega a bola · PULAR desvia';
    pl[p.id]={l:r,c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ph==='end'?'Fim! '+g.rw[0]+' x '+g.rw[1]:TN[0]+' '+alive(g,0).length+' × '+alive(g,1).length+' '+TN[1]+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')};}
window.Queimada={create,step,render,rank,cx,BTNS:[{l:'AÇÃO',c:'#FF5A5A',t:'charge',ms:900},{l:'PULAR',c:'#7CFF6B'}]};
})();
