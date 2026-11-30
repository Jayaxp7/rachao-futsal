// ===== Dominó (duplas) =====
// Jogo de TV: 4 jogadores em duplas (1º+3º contra 2º+4º). Cada celular mostra as pedras do jogador; toca na pedra pra jogar.
// Ganha a dupla que vencer 3 rodadas. Pedras e mão desenhadas em pixel art aqui mesmo.
// Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, AC.
'use strict';
(function(){
const CW=1600,CH=900,U=39,WIN=3,TURN=30;
const TC=['#FFD43B','#4DA3FF'],TN=['DUPLA AMARELA','DUPLA AZUL'];
const TILES=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)TILES.push([a,b]);
const SEAT=[{x:800,y:842,a:0},{x:92,y:450,a:1},{x:800,y:86,a:0},{x:1508,y:450,a:1}];

// ---------- pixel art ----------
const PIPS={0:[],1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],6:[[0,0],[1,0],[2,0],[0,2],[1,2],[2,2]]};
const PIPC=['#23202a','#d6303a','#1f6fd1','#1f9a4a','#c46a10','#8a3fc0','#23202a'];
const cache={};
// pedra deitada 26x13 px: valor l na esquerda, r na direita
function face(l,r){const k=l+''+r;if(cache[k])return cache[k];const c=document.createElement('canvas');c.width=26;c.height=13;const b=c.getContext('2d');
  const P=(x,y,w,h,col)=>{b.fillStyle=col;b.fillRect(x,y,w,h);};
  P(1,0,24,13,'#3a2a20');P(0,1,26,11,'#3a2a20');
  P(1,1,24,11,'#f3ead2');P(1,1,24,1,'#fffaf0');P(1,11,24,1,'#cdbf9e');P(24,1,1,11,'#d9ccad');
  P(13,2,1,9,'#8a7a62');
  [l,r].forEach((v,h)=>{const ox=h?14:2;PIPS[v].forEach(([i,j])=>{P(ox+1+i*3+(v===6?0:0),2+j*3+(v===6&&j===2?0:0),2,2,PIPC[v]);});});
  cache[k]=c;return c;}
function back(){if(cache.bk)return cache.bk;const c=document.createElement('canvas');c.width=26;c.height=13;const b=c.getContext('2d');
  const P=(x,y,w,h,col)=>{b.fillStyle=col;b.fillRect(x,y,w,h);};
  P(1,0,24,13,'#3a2a20');P(0,1,26,11,'#3a2a20');P(1,1,24,11,'#8a2d2d');P(1,1,24,1,'#b44a42');P(1,11,24,1,'#5e1e1e');P(11,5,4,3,'#d9a441');cache.bk=c;return c;}
// desenha a pedra com o centro em (x,y); vert = em pé (l em cima)
function drawTile(c,l,r,x,y,vert,s,alpha){const f=face(l,r);s=s||3;c.save();c.translate(Math.round(x),Math.round(y));if(vert)c.rotate(Math.PI/2);
  if(alpha!=null)c.globalAlpha=alpha;c.imageSmoothingEnabled=false;c.fillStyle='rgba(0,0,0,.28)';c.fillRect(-13*s+(vert?s:s),-6.5*s+(vert?-s:s),26*s,13*s);
  c.drawImage(f,-13*s,-6.5*s,26*s,13*s);c.restore();}
function drawBack(c,x,y,vert,s){const f=back();c.save();c.translate(Math.round(x),Math.round(y));if(vert)c.rotate(Math.PI/2);c.imageSmoothingEnabled=false;c.drawImage(f,-13*s,-6.5*s,26*s,13*s);c.restore();}
// mão em pixel art (dedos pra baixo); (x,y) = ponta dos dedos
function drawHand(c,x,y,col,P){P=P||7;const ox=Math.round(x-7*P),oy=Math.round(y-19*P);
  const shapes=[[4,0,7,6,col],[1,6,12,7,'#e8a878'],[1,12,2,6,'#e8a878'],[4,12,2,7,'#e8a878'],[7,12,2,7,'#e8a878'],[10,12,2,6,'#e8a878'],[12,8,3,5,'#e8a878']];
  c.fillStyle='#5a2e1a';shapes.forEach(s=>c.fillRect(ox+(s[0]-1)*P,oy+(s[1]-1)*P,(s[2]+2)*P,(s[3]+2)*P));
  shapes.forEach(s=>{c.fillStyle=s[4];c.fillRect(ox+s[0]*P,oy+s[1]*P,s[2]*P,s[3]*P);});
  c.fillStyle='rgba(0,0,0,.25)';c.fillRect(ox+4*P,oy+4*P,7*P,2*P);
  c.fillStyle='#f6c8a0';c.fillRect(ox+2*P,oy+7*P,6*P,2*P);c.fillRect(ox+4*P,oy+13*P,1*P,4*P);c.fillRect(ox+7*P,oy+13*P,1*P,4*P);
  c.fillStyle='#b8744a';c.fillRect(ox+3*P,oy+12*P,1*P,5*P);c.fillRect(ox+6*P,oy+12*P,1*P,6*P);c.fillRect(ox+9*P,oy+12*P,1*P,6*P);c.fillRect(ox+1*P,oy+11*P,12*P,1*P);}

// ---------- regras ----------
let sd=1;const rnd=()=>{sd=(sd*9301+49297)%233280;return sd/233280;};
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function pips(p){return p.hand.reduce((s,id)=>s+TILES[id][0]+TILES[id][1],0);}
// lados possíveis: bit1 = esquerda, bit2 = direita, 4 = mesa vazia
function sides(g,id){const[a,b]=TILES[id];if(!g.ch)return(g.round===1&&!g.ch&&g.must!=null&&id!==g.must)?0:4;
  let m=0;if(a===g.e[0]||b===g.e[0])m|=1;if(a===g.e[1]||b===g.e[1])m|=2;return m;}
function canAny(g,p){return p.hand.some(id=>sides(g,id));}

function create(players){const g={t:0,ph:'play',round:0,wins:[0,0],fl:[],slam:null,shake:0,dust:[],starter:-1,msg:'',
  ps:players.slice(0,4).map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,team:i%2,col:TC[i%2],hand:[],seq:null,ix:i}))};
  newRound(g);return g;}
function newRound(g){g.round++;const deck=shuffle(TILES.map((_,i)=>i));g.ps.forEach((p,i)=>p.hand=deck.slice(i*7,i*7+7).sort((x,y)=>TILES[x][0]+TILES[x][1]-TILES[y][0]-TILES[y][1]));
  g.ch=null;g.L=[];g.R=[];g.e=[-1,-1];g.passes=0;g.rs='play';g.rT=0;g.last=-1;g.must=null;g.reveal=false;
  if(g.round===1||g.starter<0){const six=TILES.findIndex(t=>t[0]===6&&t[1]===6);g.turn=g.ps.findIndex(p=>p.hand.includes(six));g.must=six;}
  else g.turn=g.starter;
  g.tT=0;g.botT=1.6+Math.random()*.8;g.msg=g.round===1?'Quem tem a carroça de 6 começa!':'Rodada '+g.round;g.msgT=2.5;}
function place(g,pi,id,side){const p=g.ps[pi],[a,b]=TILES[id],m=sides(g,id);if(!m)return false;
  let ps_=0;if(m===4){g.ch={id,l:a,r:b,dbl:a===b};g.e=[a,b];g.must=null;}
  else{let s=side===1?1:side===2?2:0;if(!(m&s))s=(m&1)?1:2;const k=s===1?0:1,inV=g.e[k],outV=a===inV?b:a;
    (s===1?g.L:g.R).push({id,inV,outV,dbl:a===b});g.e[k]=outV;ps_=s;}
  p.hand.splice(p.hand.indexOf(id),1);g.passes=0;g.last=pi;
  const out=!p.hand.length,pos=lastPos(g,ps_);
  g.slam={x:pos.x,y:pos.y,t:0,big:out,col:p.col,hit:false};snd('whoosh');
  if(out)endRound(g,p.team,pi,'BATEU!');else{g.turn=(pi+1)%4;g.tT=0;g.botT=1.3+Math.random()*1;}
  return true;}
function pass(g,pi){const p=g.ps[pi];g.passes++;float(g,SEAT[pi].x+(pi===1?150:pi===3?-150:0),SEAT[pi].y-(pi===0?110:pi===2?-110:70),'PASSOU','#FF8A8A');snd('pass');
  if(g.passes>=4){const s=[0,1].map(t=>g.ps.filter(q=>q.team===t).reduce((x,q)=>x+pips(q),0));
    const w=s[0]===s[1]?(g.last>=0?g.ps[g.last].team:0):(s[0]<s[1]?0:1);
    const st=g.ps.filter(q=>q.team===w).sort((x,y)=>pips(x)-pips(y))[0].ix;endRound(g,w,st,'TRANCOU!',s);return;}
  g.turn=(pi+1)%4;g.tT=0;g.botT=1.3+Math.random()*1;}
function endRound(g,team,starter,why,s){g.wins[team]++;g.starter=starter;g.rs='round';g.rT=0;g.reveal=true;
  const nm=g.ps.filter(q=>q.team===team).map(q=>q._nm||q.name).join(' & ');
  g.why=why;g.rmsg=why+' Ponto da '+TN[team]+(s?' ('+s[team]+' x '+s[1-team]+' pontos)':'');g.rteam=team;
  if(typeof narrate==='function')narrate(why==='BATEU!'?'Bateu! Ponto pra '+nm:'Trancou! Ponto pra '+nm);
  if(g.wins[team]>=WIN){g.final=true;}}
function botPick(g,p){let best=null,bs=-1;p.hand.forEach(id=>{const m=sides(g,id);if(!m)return;const[a,b]=TILES[id];const sc=a+b+(a===b?8:0);if(sc>bs){bs=sc;best=id;}});
  if(best==null)return null;const m=sides(g,best);return[best,m===3?(Math.random()<.5?1:2):m&1?1:m&2?2:0];}
function step(g,dt,inputs){g.t+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);g.shake=Math.max(0,g.shake-dt*40);if(g.msgT>0)g.msgT-=dt;
  g.dust=g.dust.filter(d=>(d.t-=dt)>0);g.dust.forEach(d=>{d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=200*dt;});
  if(g.slam){const s=g.slam;s.t+=dt;if(!s.hit&&s.t>=.2){s.hit=true;g.shake=s.big?22:10;snd(s.big?'big':'slam');
      for(let i=0;i<(s.big?26:12);i++){const a=Math.random()*Math.PI*2,v=80+Math.random()*(s.big?320:180);g.dust.push({x:s.x,y:s.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.5-60,t:.5+Math.random()*.4});}
      float(g,s.x-70,s.y-130,s.big?'BATEU!':['PÁ!','TOMA!','PÁ!','BUM!'][Math.floor(Math.random()*4)],s.big?'#FFD43B':'#fff');}
    if(s.t>.75)g.slam=null;}
  if(g.ph==='end')return;
  if(g.rs==='round'){g.rT+=dt;if(g.rT>5.5){if(g.final){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);}else newRound(g);}return;}
  if(g.slam&&!g.slam.hit)return;
  // entradas dos celulares (a seq só conta se mudou)
  g.ps.forEach((p,i)=>{if(p.bot)return;const c=inputs&&inputs[p.id],d=c&&Array.isArray(c.d)?c.d:null;if(!d)return;const sq=+d[0]||0;
    if(p.seq==null){p.seq=sq;return;}if(sq===p.seq)return;p.seq=sq;
    if(g.turn===i&&p.hand.includes(+d[1])&&sides(g,+d[1]))place(g,i,+d[1],+d[2]||0);});
  if(g.rs!=='play'||(g.slam&&!g.slam.hit))return;
  g.tT+=dt;const p=g.ps[g.turn];
  if(!canAny(g,p)){if(g.tT>1.4)pass(g,g.turn);return;}
  if(p.bot){if(g.tT>g.botT){const m=botPick(g,p);if(m)place(g,g.turn,m[0],m[1]);}}
  else if(g.tT>TURN){const m=botPick(g,p);if(m){float(g,SEAT[g.turn].x+(g.turn===1?150:g.turn===3?-150:0),SEAT[g.turn].y+(g.turn===2?110:-110),'DEMOROU!','#FF8A8A');place(g,g.turn,m[0],m[1]);}}
}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.2});}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='slam'){tone(t,.22,'sine',150,45,.35);noise(t,.14,'lowpass',600,.7,.28,.002);noise(t,.05,'highpass',2500,.7,.08,.001);}
  else if(k==='big'){tone(t,.35,'sine',130,35,.5);noise(t,.25,'lowpass',500,.7,.4,.002);noise(t+.06,.2,'lowpass',900,.7,.2,.002);}
  else if(k==='whoosh'){noise(t,.16,'bandpass',1400,1.5,.05,.08);}
  else if(k==='pass'){tone(t,.18,'square',300,200,.05);}}

// ---------- mesa ----------
function layout(g){const out=[];if(!g.ch)return out;const c=g.ch,cw=c.dbl?U:2*U;
  out.push({l:c.l,r:c.r,x:CW/2,y:CH/2,v:c.dbl,id:c.id});
  [[g.R,1],[g.L,-1]].forEach(([arm,d0])=>{let x=CW/2+d0*cw/2,y=CH/2,dir=d0;const rd=d0;
    arm.forEach(e=>{const w=e.dbl?U:2*U,bound=dir>0?CW-240:240;
      if((dir>0&&x+w>bound)||(dir<0&&x-w<bound)){
        out.push({l:rd>0?e.inV:e.outV,r:rd>0?e.outV:e.inV,x:x+dir*U/2,y:y+rd*U,v:true,id:e.id});y+=rd*1.5*U;dir=-dir;return;}
      if(e.dbl)out.push({l:e.inV,r:e.outV,x:x+dir*U/2,y,v:true,id:e.id});
      else out.push({l:dir>0?e.inV:e.outV,r:dir>0?e.outV:e.inV,x:x+dir*U,y,v:false,id:e.id});
      x+=dir*w;});});
  return out;}
function lastPos(g,which){const L=layout(g);if(which===0)return L[0];const arm=which===1?g.L:g.R,id=arm[arm.length-1].id;return L.find(o=>o.id===id)||L[0];}

function render(g,dt,names){
  const top=6,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,t=g.t,nm=names||{};
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,10));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#2a160b';ctx.fillRect(0,0,SW,SH);
  const sh=g.shake,sx=sh?(Math.random()-.5)*sh:0,sy=sh?(Math.random()-.5)*sh:0;
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*(ox+sx*k),DPR*(oy+sy*k));ctx.imageSmoothingEnabled=false;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  // mesa de madeira + feltro
  for(let i=0;i<CH/30;i++)R(0,i*30,CW,30,i%2?'#7a4a24':'#84522a');for(let i=0;i<CH/30;i++)R(((i*373)%CW),i*30+12,60,4,'#6a3e1c');
  R(150,110,CW-300,CH-220,'#1d5e3a');R(150,110,CW-300,8,'#164a2d');R(150,CH-118,CW-300,8,'#2a7a4c');
  for(let i=0;i<120;i++){const x=150+((i*733)%(CW-300)),y=110+((i*397)%(CH-220));R(x,y,4,4,'#226a42');}
  R(142,102,CW-284,8,'#4a2a12');R(142,CH-110,CW-284,8,'#4a2a12');R(142,102,8,CH-204,'#4a2a12');R(CW-150,102,8,CH-204,'#4a2a12');
  // pedras na mesa
  const L=layout(g),s=g.slam,hide=s&&!s.hit?L.find(o=>Math.abs(o.x-s.x)<1&&Math.abs(o.y-s.y)<1):null;
  const hop=s&&s.hit&&s.big?Math.max(0,Math.sin((s.t-.2)*14))*10*(1-(s.t-.2)/.55):0;
  L.forEach(o=>{if(o===hide)return;drawTile(ctx,o.l,o.r,o.x,o.y-hop*((o.id%3)/2+.3),o.v,3);});
  if(!g.ch&&g.rs==='play'){ctx.font='26px Bungee, Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillText(g.round===1?'QUEM TEM A CARROÇA DE 6 COMEÇA':'MESA LIMPA',CW/2,CH/2);}
  // jogadores
  g.ps.forEach((p,i)=>{const S=SEAT[i],me=g.turn===i&&g.rs==='play',C=window.Crab;
    const n=p.hand.length;
    if(g.reveal){p.hand.forEach((id,j)=>{const o=(j-(n-1)/2)*(S.a?44:84);drawTile(ctx,TILES[id][0],TILES[id][1],S.a?S.x+(i===1?50:-50):S.x+o,S.a?S.y+o:S.y+(i===0?-58:58),S.a,1.6*1.0+.4,1);});}
    else for(let j=0;j<n;j++){const o=(j-(n-1)/2)*(S.a?24:48);drawBack(ctx,S.a?S.x+(i===1?44:-44):S.x+o,S.a?S.y+o:S.y+(i===0?-50:50),S.a,1.6);}
    // placa com nome
    ctx.font='800 20px Inter';const tw=Math.max(120,ctx.measureText(p._nm).width+70),bx=S.x-tw/2,by=S.y-22;
    if(me){const a=.5+.5*Math.sin(t*8);R(bx-6,by-6,tw+12,56,'rgba(255,212,59,'+(.35+.4*a)+')');}
    R(bx,by,tw,44,'rgba(0,0,0,.7)');R(bx,by,8,44,p.col);
    if(C&&C.SP&&C.SP.ppl){const P=C.SP.ppl[p.ix%C.SP.ppl.length];C.spr(P[0],P[1],bx+30,S.y,2.2,false);}
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=p.col;ctx.fillText(p._nm,bx+52,S.y);
    if(me&&!p.bot){const f=clamp(1-g.tT/TURN,0,1);R(bx,by+44,tw*f,5,f<.3?'#FF5A5A':'#7CFF6B');}
    if(me){ctx.font='13px Bungee, Inter';ctx.textAlign='center';ctx.fillStyle='#FFD43B';ctx.fillText(p.bot?'PENSANDO…':'SUA VEZ!',S.x,by-16);}});
  // mão batendo
  if(s){const tt=s.t,y=tt<.2?s.y-520+520*Math.pow(tt/.2,2):tt<.42?s.y+(tt<.24?6:0):s.y-(tt-.42)*1800;
    if(!s.hit){const o=L.find(q=>Math.abs(q.x-s.x)<1&&Math.abs(q.y-s.y)<1);if(o)drawTile(ctx,o.l,o.r,o.x,y-14,o.v,3);}
    drawHand(ctx,s.x+18,y+(s.hit?8:-6),s.col,s.big?8:7);
    if(s.hit&&tt<.4){ctx.strokeStyle='rgba(255,255,255,'+(1-(tt-.2)/.2)+')';ctx.lineWidth=6;const r=(tt-.2)*(s.big?900:500);ctx.beginPath();ctx.ellipse(s.x,s.y,r,r*.45,0,0,Math.PI*2);ctx.stroke();}}
  g.dust.forEach(d=>R(d.x-4,d.y-4,8,8,'rgba(240,230,200,'+Math.min(1,d.t*2)+')'));
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);ctx.font='44px Bungee, Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.7)';
    const y=f.y-(1.2-f.t)*40;ctx.strokeText(f.txt,f.x,y);ctx.fillStyle=f.col;ctx.fillText(f.txt,f.x,y);ctx.globalAlpha=1;});
  // placar
  ctx.textBaseline='middle';R(CW/2-330,4,660,40,'rgba(0,0,0,.6)');ctx.font='30px Bungee, Inter';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('×',CW/2,25);
  [0,1].forEach(tm=>{const d=tm?1:-1;ctx.font='30px Bungee, Inter';ctx.textAlign='center';ctx.fillStyle=TC[tm];ctx.fillText(g.wins[tm],CW/2+d*36,25);
    ctx.font='800 17px Inter';ctx.textAlign=tm?'left':'right';ctx.fillText(g.ps.filter(q=>q.team===tm).map(q=>q._nm).join(' & '),CW/2+d*64,25);});
  ctx.textAlign='center';ctx.font='15px Bungee, Inter';ctx.fillStyle='rgba(255,255,255,.75)';
  ctx.fillText('RODADA '+g.round+' · QUEM FIZER '+WIN+' GANHA'+(g.e[0]>=0&&g.rs==='play'?'  ·  PONTAS '+g.e[0]+' E '+g.e[1]:''),CW/2,CH-14);
  if(g.msgT>0&&g.rs==='play'){ctx.globalAlpha=clamp(g.msgT,0,1);ctx.font='36px Bungee, Inter';ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(g.msg.toUpperCase(),CW/2,CH/2-150);ctx.fillStyle='#fff';ctx.fillText(g.msg.toUpperCase(),CW/2,CH/2-150);ctx.globalAlpha=1;}
  if(g.rs==='round'&&g.rT>.8){const a=clamp((g.rT-.8)*3,0,1);ctx.globalAlpha=a;R(300,CH/2-90,CW-600,180,'rgba(0,0,0,.78)');R(300,CH/2-90,CW-600,8,TC[g.rteam]);
    ctx.font='60px Bungee, Inter';ctx.fillStyle=TC[g.rteam];ctx.fillText(g.final?TN[g.rteam]+' VENCEU!':g.why,CW/2,CH/2-25);
    ctx.font='800 22px Inter';ctx.fillStyle='#fff';ctx.fillText(g.final?'Placar final '+g.wins[0]+' x '+g.wins[1]:g.rmsg,CW/2,CH/2+45);ctx.globalAlpha=1;}
}
function rank(g){return g.ps.slice().sort((a,b)=>g.wins[b.team]-g.wins[a.team]||a.ix-b.ix).map(p=>Object.assign(p,{tw:g.wins[p.team],score:g.wins[p.team],mate:g.ps[(p.ix+2)%4]._nm||g.ps[(p.ix+2)%4].name}));}
function cx(g){const pl={};
  g.ps.forEach((p,i)=>{if(p.bot)return;const my=g.turn===i&&g.rs==='play'&&g.ph==='play';
    pl[p.id]={l:(p.team?'🔵':'🟡')+' '+g.wins[p.team]+' x '+g.wins[1-p.team],c:p.col,
      dom:{h:p.hand.map(id=>[id,TILES[id][0],TILES[id][1],my?sides(g,id):0]),e:g.e,my:my?1:0,tl:my?Math.max(0,Math.ceil(TURN-g.tT)):0,
        w:g.rs==='round'?g.rmsg:(my?(canAny(g,p)?'SUA VEZ! Toque numa pedra':'Sem pedra… PASSOU'):'Vez de '+(g.ps[g.turn]._nm||g.ps[g.turn].name))}};});
  return{ph:g.ph==='end'?'end':'play',pl,dom:1,sc:g.ph==='end'?'Fim! '+TN[g.wins[0]>g.wins[1]?0:1]+' venceu':'Rodada '+g.round+' · '+g.wins[0]+' x '+g.wins[1]};}
window.Domino={create,step,render,rank,cx,BTNS:[],face,drawHand,TILES};
})();
