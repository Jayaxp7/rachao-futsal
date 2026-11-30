// ===== Taco (bets de rua) =====
// Jogo de TV 2x2: uma dupla rebate (um em cada casinha), a outra arremessa e busca a bola.
// Arremesso derruba a casinha → troca. Rebateu → a dupla pode CORRER cruzando os tacos (+1 por cruzada).
// Fora da base e a casinha cai → QUEIMOU, troca. Ganha quem fizer 10. Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, sWhistle, AC.
'use strict';
(function(){
const CW=1600,CH=900,WIN=10,TIME=300,BASE=70,CAS=22,RUN=1.5;
const TC=['#FFD43B','#4DA3FF'],TN=['AMARELA','AZUL'];
const END=[{x:380,y:480},{x:1220,y:480}];          // 0 = esquerda, 1 = direita
const FY0=290,FY1=700;
const d2=(a,b,c,d)=>Math.hypot(a-c,b-d);

function create(players){const g={t:0,cd:3.2,ph:'throw',phT:0,bt:0,sc:[0,0],fl:[],said:{},fx:[],run:null,fall:[0,0],
  ball:{x:0,y:0,z:0,vx:0,vy:0,vz:0,hold:-1,by:-1,tgt:-1,hit:false},
  ps:players.slice(0,4).map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,ix:i,team:i%2,col:TC[i%2],x:800,y:480,sw:0,lp:null,lr:null,lc:null,face:1,home:0,ai:{t:0}}))};
  roles(g);return g;}
// papéis: batedores nas bases, quem arremessa atrás de cada casinha
function roles(g){const bat=g.ps.filter(p=>p.team===g.bt),fld=g.ps.filter(p=>p.team!==g.bt);
  g.base=[bat[0]?bat[0].ix:-1,bat[1]?bat[1].ix:-1];g.fld=fld.map(p=>p.ix);
  fld.forEach((p,k)=>p.home=k===0?1:0);bat.forEach((p,k)=>p.home=k);
  g.ps.forEach(p=>{const s=spot(g,p);p.x=s.x;p.y=s.y;});
  give(g,fld[0]?fld[0].ix:-1);g.run=null;g.fall=[0,0];}
function isBat(g,p){return p.team===g.bt;}
function spot(g,p){const e=END[p.home],dir=p.home===0?1:-1;if(isBat(g,p)){const k=g.base.indexOf(p.ix);const E=END[k<0?0:k],dd=k===0?1:-1;return{x:E.x+dd*42,y:E.y+34};}
  return{x:e.x-dir*130,y:e.y};}
function give(g,ix){const b=g.ball;b.hold=ix;b.vx=b.vy=b.vz=b.z=0;b.hit=false;b.tgt=-1;g.ph='throw';g.phT=0;const p=g.ps[ix];if(p){p.ai.t=1.2+Math.random()*.8;}}
function inBase(g,k){if(g.run)return false;const p=g.ps[g.base[k]];if(!p)return false;return d2(p.x,p.y,END[k].x,END[k].y)<BASE;}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.4});}
function say(t){if(typeof narrate==='function')narrate(t);}
function throwBall(g,p,tx,ty,spd){const b=g.ball,a=Math.atan2(ty-p.y,tx-p.x);b.hold=-1;b.by=p.ix;b.x=p.x+Math.cos(a)*20;b.y=p.y+Math.sin(a)*20;b.z=14;b.vx=Math.cos(a)*spd;b.vy=Math.sin(a)*spd;b.vz=60;p.sw=.2;snd('throw');}
function swap(g,why){g.ph='swap';g.phT=0;g.why=why;float(g,800,400,why,'#FF8A8A');snd('fall');say(why==='QUEIMOU!'?'Queimou! Troca!':'Derrubou! Troca!');}

function step(g,dt,inputs){g.t+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);g.fx=g.fx.filter(f=>(f.t-=dt)>0);g.fx.forEach(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=600*dt;f.r+=f.vr*dt;});
  if(g.ph==='end')return;
  const IN=p=>{const c=!p.bot&&inputs&&inputs[p.id];const j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)?c.b:[],B=i=>Array.isArray(b[i])?b[i]:[0,0,0,9999,9999];
    const a=B(0),r=B(1);const o={jx:clamp((+j[0]||0)/100,-1,1),jy:clamp((+j[1]||0)/100,-1,1),press:false,rel:false,ms:+a[2]||0,ra:+a[4],run:false};
    if(p.lp==null){p.lp=a[0]|0;p.lr=a[1]|0;p.lc=r[0]|0;}
    if((a[0]|0)>p.lp){p.lp=a[0]|0;o.press=true;}if((a[1]|0)>p.lr){p.lr=a[1]|0;o.rel=true;}if((r[0]|0)>p.lc){p.lc=r[0]|0;o.run=true;}return o;};
  const ins=g.ps.map(p=>p.bot?null:IN(p));
  if(g.cd>0){g.cd-=dt;if(g.cd<=0)say('Taco na mão!');return;}
  g.phT+=dt;const b=g.ball;g.ps.forEach(p=>p.sw=Math.max(0,p.sw-dt));
  if(g.ph==='swap'){if(g.phT>2.2){g.bt=1-g.bt;roles(g);}return;}
  // ---- corrida (cruzar os tacos)
  if(g.run){g.run.t+=dt;const f=Math.min(1,g.run.t/RUN);
    [0,1].forEach(k=>{const p=g.ps[g.base[k]];if(!p)return;const A=END[k],B2=END[1-k],dy=k?-1:1;p.x=A.x+(B2.x-A.x)*f+(k?-42:42)*(1-f)+(k?42:-42)*f;p.y=A.y+34+Math.sin(f*Math.PI)*70*dy;p.face=k?-1:1;});
    if(!g.run.mid&&f>.5){g.run.mid=1;snd('clack');}
    if(f>=1){g.base=[g.base[1],g.base[0]];g.run=null;g.sc[g.bt]++;float(g,800,320,'CRUZOU! +1',TC[g.bt]);snd('point');
      if(g.sc[g.bt]>=WIN){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);say('Dupla '+TN[g.bt].toLowerCase()+' venceu!');return;}}}
  // batedores voltam pro lugar quando não estão correndo
  if(!g.run)g.base.forEach((ix,k)=>{const p=g.ps[ix];if(!p)return;const s=spot(g,p);p.x+=(s.x-p.x)*Math.min(1,dt*8);p.y+=(s.y-p.y)*Math.min(1,dt*8);p.face=k?-1:1;});
  // ---- arremesso
  if(g.ph==='throw'){const p=g.ps[b.hold];if(!p){g.ph='loose';return;}const s=spot(g,p);p.x+=(s.x-p.x)*Math.min(1,dt*6);p.y+=(s.y-p.y)*Math.min(1,dt*6);
    const O=END[1-p.home];p.face=O.x>p.x?1:-1;b.x=p.x+p.face*16;b.y=p.y-6;
    const i=ins[p.ix];let go=null;
    if(p.bot){p.ai.t-=dt;if(p.ai.t<=0)go={y:O.y+(Math.random()-.5)*44,pw:.55+Math.random()*.4};}
    else{p.aim=clamp(i.jy,-1,1)*70;if(i.rel)go={y:O.y+p.aim,pw:clamp(i.ms/900,.25,1)};else if(g.phT>9)go={y:O.y,pw:.7};}
    if(go){throwBall(g,p,O.x,go.y,620+go.pw*460);b.tgt=1-p.home;g.ph='fly';g.phT=0;g.botSw=40+Math.random()*40;g.botHit=Math.random()<.72;}
    return;}
  // ---- bola em movimento
  if(b.hold<0){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vz-=900*dt;b.z+=b.vz*dt;if(b.z<=0){b.z=0;b.vz=Math.abs(b.vz)>120?-b.vz*.35:0;}
    const fr=b.z>0?.25:(g.ph==='fly'?.45:b.hit?1.2:.9);b.vx*=Math.exp(-fr*dt);b.vy*=Math.exp(-fr*dt);
    if(b.x<40||b.x>CW-40){b.vx*=-.5;b.x=clamp(b.x,40,CW-40);}if(b.y<FY0||b.y>FY1){b.vy*=-.5;b.y=clamp(b.y,FY0,FY1);}
    // casinhas
    for(let k=0;k<2;k++){if(g.fall[k]||b.z>34)continue;if(g.ph==='fly'&&k!==b.tgt)continue;if(g.ph!=='fly'&&!g.fld.includes(b.by))continue;if(d2(b.x,b.y,END[k].x,END[k].y)<CAS){
      if(g.ph==='fly'){knock(g,k);swap(g,'DERRUBOU!');return;}
      if(!inBase(g,k)){knock(g,k);swap(g,'QUEIMOU!');return;}
      b.vx*=-.4;b.vy*=-.4;float(g,END[k].x,END[k].y-60,'SALVO!','#7CFF6B');}}}
  // ---- rebater
  if(g.ph==='fly'){const k=b.tgt,bt=g.ps[g.base[k]];
    if(bt){const i=ins[bt.ix],dist=d2(b.x,b.y,END[k].x,END[k].y),near=dist<95&&b.z<40;let sw=false;
      if(bt.bot){if(g.botHit&&dist<g.botSw&&dist>20)sw=true;}else if(i.press&&bt.sw<=0)sw=true;
      if(sw){bt.sw=.25;snd('swing');if(near){const q=clamp(1-Math.abs(dist-50)/55,0,1),dir=k===0?1:-1;
          let a=(i&&(i.jx||i.jy))?Math.atan2(i.jy,i.jx):(dir>0?0:Math.PI)+(Math.random()-.5)*1.6;
          if(Math.cos(a)*dir<.15)a=(dir>0?0:Math.PI)+Math.sign(Math.sin(a)||1)*1.2;
          const sp=420+q*780;b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;b.vz=200+q*260;b.hit=true;g.ph='loose';g.phT=0;b.by=bt.ix;
          float(g,bt.x,bt.y-70,q>.7?'TACADA!':'PEGOU!','#fff');snd('hit');if(q>.8)say('Que tacada!');g.botRun=.5+Math.random()*.8;}
        else g.botHit=false;}}
    if(Math.hypot(b.vx,b.vy)<40||g.phT>4){g.ph='retrieve';g.phT=0;}}
  // ---- campo: buscar a bola
  if(g.ph==='loose'||g.ph==='retrieve'||g.ph==='fly'){
    const fl=g.fld.map(ix=>g.ps[ix]).filter(Boolean);
    const chaser=fl.slice().sort((a,c)=>d2(a.x,a.y,b.x,b.y)-d2(c.x,c.y,b.x,b.y))[0];
    fl.forEach(p=>{if(b.hold===p.ix)return;let vx=0,vy=0;
      if(p.bot){if(g.ph!=='fly'&&b.hold<0&&p===chaser){vx=b.x-p.x;vy=b.y-p.y;}else{const s=spot(g,p);vx=s.x-p.x;vy=s.y-p.y;}const m=Math.hypot(vx,vy);if(m>6){vx/=m;vy/=m;}else vx=vy=0;}
      else{const i=ins[p.ix];vx=i.jx;vy=i.jy;}
      const sp=g.ph==='fly'?120:310;p.x=clamp(p.x+vx*sp*dt,60,CW-60);p.y=clamp(p.y+vy*sp*dt,FY0,FY1);if(vx)p.face=vx>0?1:-1;
      if(g.ph!=='fly'&&b.hold<0&&b.z<28&&d2(p.x,p.y,b.x,b.y)<30){b.hold=p.ix;b.vx=b.vy=b.vz=b.z=0;p.ai.t=.25+Math.random()*.35;p.ai.wait=0;snd('catch');}});}
  // ---- quem está com a bola no campo
  if((g.ph==='loose'||g.ph==='retrieve')&&b.hold>=0){const p=g.ps[b.hold];b.x=p.x+p.face*14;b.y=p.y-4;
    const running=!!g.run,i=ins[p.ix];
    const pick=()=>{let k=d2(p.x,p.y,END[0].x,END[0].y)<d2(p.x,p.y,END[1].x,END[1].y)?0:1;if(i&&isFinite(i.ra)&&i.ra!==9999){const a=i.ra/100;k=Math.cos(a)<0?0:1;}else if(inBase(g,k)&&!inBase(g,1-k))k=1-k;return k;};
    if(p.bot){p.ai.t-=dt;if(running&&p.ai.t<=0){const k=pick(),e=(Math.random()-.5)*(30+d2(p.x,p.y,END[k].x,END[k].y)*.06);throwBall(g,p,END[k].x+e,END[k].y+e*.6,980);b.tgt=-1;}
      else if(!running){p.ai.wait=(p.ai.wait||0)+dt;if(p.ai.wait>1.1)give(g,p.ix);}}
    else{if(i.rel&&g.phT>.2){const k=pick();throwBall(g,p,END[k].x,END[k].y,1000);}else if(!running){p.ai.wait=(p.ai.wait||0)+dt;if(p.ai.wait>2.5)give(g,p.ix);}}}
  // ---- correr
  if(g.ph==='loose'&&!g.run){const bats=g.base.map(ix=>g.ps[ix]).filter(Boolean);let go=bats.some(p=>!p.bot&&ins[p.ix].run);
    if(!go&&bats.length&&bats.every(p=>p.bot)){g.botRun-=dt;const near=Math.min(...g.fld.map(ix=>g.ps[ix]).filter(Boolean).map(p=>d2(p.x,p.y,b.x,b.y)));
      if(g.botRun<=0&&b.hold<0&&near>230){go=true;g.botRun=.6+Math.random();}}
    if(go){g.run={t:0};snd('go');}}
  if(g.t-3.2>=TIME){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);}
}
function knock(g,k){g.fall[k]=1;for(let s=0;s<3;s++)g.fx.push({x:END[k].x+(s-1)*8,y:END[k].y-20,vx:(s-1)*160+(Math.random()-.5)*80,vy:-260-Math.random()*120,r:0,vr:(Math.random()-.5)*20,t:1.2});}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='throw'){noise(t,.12,'bandpass',1500,1.5,.05,.02);}
  else if(k==='swing'){noise(t,.1,'bandpass',900,1,.06,.03);}
  else if(k==='hit'){tone(t,.08,'square',900,300,.12);noise(t,.06,'highpass',2000,.7,.12,.001);}
  else if(k==='clack'){tone(t,.05,'square',1400,0,.1);tone(t+.06,.05,'square',1200,0,.1);}
  else if(k==='point'){[660,880].forEach((f,i)=>tone(t+i*.08,.12,'triangle',f,0,.08));}
  else if(k==='fall'){noise(t,.3,'lowpass',900,.7,.2,.002);tone(t,.3,'sawtooth',220,80,.06);}
  else if(k==='catch'){tone(t,.06,'sine',300,200,.15);}
  else if(k==='go'){tone(t,.1,'square',520,0,.06);}}

// ---------- desenho (pixel art) ----------
function render(g,dt,names){
  const top=6,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,nm=names||{},t=g.t,C=window.Crab;
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,10));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1a1410';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  // casas
  const HC=['#e8a0a0','#a0c8e8','#f0d890','#b8e0a8','#e0b8e8','#f0c0a0'];
  for(let i=0;i<9;i++){const x=i*180-10,h=150+((i*37)%50),c=HC[i%HC.length];R(x,230-h,180,h,c);R(x,230-h,180,10,'#7a3a2a');R(x,230-h-16,180,16,'#a04a32');
    R(x+20,230-h+40,34,30,'#5a7090');R(x+24,230-h+44,26,22,'#9ac0e0');R(x+110,230-70,40,70,'#6a4020');R(x+142,230-38,4,4,'#ffd34a');R(x+70,230-h+40,30,30,'#5a7090');}
  R(0,230,CW,40,'#b8b0a0');for(let x=0;x<CW;x+=60)R(x,230,4,40,'#9a9284');
  // rua de terra
  R(0,270,CW,450,'#c8a070');for(let i=0;i<260;i++){const x=(i*733)%CW,y=270+((i*397)%450);R(x,y,(i%3)+3,3,i%2?'#b48a5c':'#d8b484');}
  R(0,720,CW,40,'#b8b0a0');for(let x=0;x<CW;x+=60)R(x,720,4,40,'#9a9284');R(0,760,CW,140,'#5aa03a');
  if(window.SPR)for(let i=0;i<8;i++)SPR.draw(ctx,'town',[3,4,15,16][i%4],100+i*200,830,4);
  // bases (círculos de giz) e casinhas
  END.forEach((E,k)=>{ctx.fillStyle='rgba(255,255,255,.75)';for(let a=0;a<40;a++){const an=a/40*Math.PI*2;if(a%2)R(E.x+Math.cos(an)*BASE-3,E.y+Math.sin(an)*BASE*.6-3,6,6,'rgba(255,255,255,.8)');}
    if(!g.fall[k]){R(E.x-14,E.y+4,28,6,'rgba(0,0,0,.25)');R(E.x-12,E.y-30,4,36,'#6a4020');R(E.x+8,E.y-30,4,36,'#6a4020');R(E.x-2,E.y-34,4,40,'#8a5a2a');R(E.x-14,E.y-34,28,4,'#a06a30');}});
  g.fx.forEach(f=>{ctx.save();ctx.translate(Math.round(f.x),Math.round(f.y));ctx.rotate(f.r);R(-2,-18,4,36,'#8a5a2a');ctx.restore();});
  // linha do meio
  for(let y=290;y<700;y+=40)R(798,y,4,20,'rgba(255,255,255,.35)');
  // jogadores (ordem por y)
  const b=g.ball;g.ps.slice().sort((a,c)=>a.y-c.y).forEach(p=>{const x=p.x,y=p.y,bat=isBat(g,p);
    R(x-18,y+20,36,8,'rgba(0,0,0,.25)');ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y+24),22,8,0,0,Math.PI*2);ctx.fill();
    if(C&&C.SP&&C.SP.ppl){const P=C.SP.ppl[p.ix%C.SP.ppl.length];C.spr(P[0],P[1],x,y,3.4,p.face<0);}
    if(bat){ctx.save();ctx.translate(Math.round(x+p.face*14),Math.round(y+4));const sw=p.sw>0?(1-p.sw/.25):0;ctx.rotate(p.face*(-.9+sw*2.6));R(-3,-46,7,46,'#8a5a2a');R(-3,-46,7,6,'#a06a30');ctx.restore();}
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 15px Inter';const tw=ctx.measureText(p._nm).width+12;R(x-tw/2,y-58,tw,20,'rgba(0,0,0,.6)');ctx.fillStyle=p.col;ctx.fillText(p._nm,x,y-48);});
  // bola
  R(b.x-10,b.y+6,20,6,'rgba(0,0,0,.3)');const by=b.y-b.z;R(b.x-9,by-9,18,18,'#fff');R(b.x-6,by-12,12,3,'#fff');R(b.x-6,by+9,12,3,'#fff');R(b.x-9,by-2,18,4,'#d6303a');R(b.x-6,by-7,4,4,'#fff8e0');
  // mira de quem arremessa
  if(g.ph==='throw'){const p=g.ps[b.hold];if(p&&!p.bot){const O=END[1-p.home];R(O.x-30,O.y+(p.aim||0)-2,60,4,'rgba(255,60,60,.7)');}}
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);ctx.textAlign='center';ctx.font='44px Bungee, Inter';ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.65)';const y=f.y-(1.4-f.t)*30;ctx.strokeText(f.txt,f.x,y);ctx.fillStyle=f.col;ctx.fillText(f.txt,f.x,y);ctx.globalAlpha=1;});
  // placar
  ctx.textBaseline='middle';R(CW/2-260,8,520,46,'rgba(0,0,0,.65)');ctx.font='30px Bungee, Inter';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('×',CW/2,32);
  [0,1].forEach(tm=>{const d=tm?1:-1;ctx.fillStyle=TC[tm];ctx.font='30px Bungee, Inter';ctx.fillText(g.sc[tm],CW/2+d*40,32);ctx.font='18px Bungee, Inter';ctx.textAlign=tm?'left':'right';
    ctx.fillText((g.bt===tm?'🏏 ':'')+TN[tm],CW/2+d*72,32);ctx.textAlign='center';});
  const left=Math.max(0,Math.ceil(TIME-Math.max(0,g.t-3.2)));ctx.font='16px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' · QUEM FIZER '+WIN+' GANHA',CW/2,70);
  const tip=g.ph==='throw'?'ARREMESSO! DERRUBE A CASINHA':g.ph==='loose'?(g.run?'CRUZANDO OS TACOS!':'CORRE! BUSCA A BOLA!'):'';if(tip){ctx.font='20px Bungee, Inter';ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillText(tip,CW/2+2,CH-110+2);ctx.fillStyle='#fff';ctx.fillText(tip,CW/2,CH-110);}
  if(g.cd>0){const n=Math.ceil(g.cd);ctx.font='120px Bungee, Inter';ctx.lineWidth=12;ctx.strokeStyle='rgba(0,0,0,.6)';const tx=n>3?'':String(n);ctx.strokeText(tx,CW/2,CH/2);ctx.fillStyle='#FFD43B';ctx.fillText(tx,CW/2,CH/2);
    ctx.font='28px Bungee, Inter';ctx.fillStyle='#fff';const m='DUPLA '+TN[g.bt]+' COMEÇA REBATENDO';ctx.strokeText(m,CW/2,CH/2+100);ctx.fillText(m,CW/2,CH/2+100);}
  if(g.ph==='end'){R(0,0,CW,CH,'rgba(0,0,0,.55)');const w=g.sc[0]===g.sc[1]?-1:g.sc[0]>g.sc[1]?0:1;ctx.font='64px Bungee, Inter';ctx.fillStyle=w<0?'#fff':TC[w];ctx.fillText(w<0?'EMPATE!':'DUPLA '+TN[w]+' VENCEU!',CW/2,CH/2-20);
    ctx.font='34px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(g.sc[0]+' x '+g.sc[1],CW/2,CH/2+50);}
}
function rank(g){return g.ps.slice().sort((a,c)=>g.sc[c.team]-g.sc[a.team]||a.ix-c.ix).map(p=>Object.assign(p,{score:g.sc[p.team],mate:(g.ps[(p.ix+2)%4]||{})._nm||(g.ps[(p.ix+2)%4]||{}).name||''}));}
function cx(g){const pl={},left=Math.max(0,Math.ceil(TIME-Math.max(0,g.t-3.2)));
  g.ps.forEach(p=>{if(p.bot)return;let r;if(isBat(g,p))r='🏏 AÇÃO rebate · CORRER cruza';else if(g.ball.hold===p.ix&&g.ph==='throw')r='🎯 segura AÇÃO e solta';else if(g.ball.hold===p.ix)r='🎯 solta AÇÃO: derruba a casinha!';else r='🧤 corre e pega a bola';
    pl[p.id]={l:r,c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ph==='end'?'Fim! '+g.sc[0]+' x '+g.sc[1]:TN[0]+' '+g.sc[0]+' x '+g.sc[1]+' '+TN[1]+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')};}
window.Taco={create,step,render,rank,cx,BTNS:[{l:'AÇÃO',c:'#FF8A3D',t:'charge',ms:900},{l:'CORRER',c:'#7CFF6B'}],TIME};
})();
