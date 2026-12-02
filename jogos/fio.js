// ===== Fio (cooperativo estilo Unravel Two) =====
// 2 a 8 bichinhos de lã presos num fio em corrente (cada um ao vizinho). O fio não deixa ninguém se afastar demais.
// Controles: joystick anda, PULAR pula, PUXAR dá um puxão no fio (joga o vizinho na sua direção).
// Dá pra pisar na cabeça de quem está embaixo (escada humana). Placas pesadas exigem VÁRIOS em cima ao mesmo tempo.
// As fases são geradas conforme o número de jogadores. Todos precisam chegar juntos na saída.
'use strict';
(function(){
const CW=1600,CH=900,GY=700,PW=28,PH=34,G=2300,JV=745,SPD=235,LEN=262,TUG_CD=1.1,YK=GY+170;
const COL=['#FF6B6B','#FFD43B','#4DA3FF','#7CFF6B','#C77DFF','#FF9F43','#2EE6D6','#FF7EB6'];
const d2=(a,b,c,d)=>Math.hypot(a-c,b-d);
const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;

// ---------- fases (geradas pelo nº de jogadores N) ----------
function build(N,li){
  const k=clamp(Math.floor(N/2),1,4),m=clamp(N,2,4);
  const L={R:[],pl:[],dr:[],hz:[],sw:[],cp:[],ex:null,sp:null,tx:[],W:0,id:0};let x=0;
  const ground=(x0,w)=>L.R.push({x:x0,y:GY,w,h:500,t:'g'});
  const R={
    flat(w){ground(x,w);x+=w;},
    cp(){L.cp.push({x:x-60,y:GY});},
    gaps(n,gw){ground(x,220);x+=220;for(let i=0;i<n;i++){L.hz.push({x:x,y:GY+120,w:gw,h:60,t:'pit'});x+=gw;ground(x,200);x+=200;}},
    wall(mm){const ht=Math.round(PH*(mm-1)+105);ground(x,520);L.R.push({x:x+220,y:GY-ht,w:90,h:ht+10,t:'w'});L.tx.push({x:x+265,y:GY-ht-34,s:'EMPILHEM '+mm});x+=520;},
    door(kk){const a=L.id++,b=L.id++;ground(x,520);
      L.pl.push({x:x+100,y:GY,w:60,need:kk,id:a,on:false,c:0});L.dr.push({x:x+205,y:GY-270,w:26,h:270,ids:[a,b],t:'door'});L.pl.push({x:x+255,y:GY,w:60,need:kk,id:b,on:false,c:0});x+=520;},
    bridge(kk){const W=N<3?172:clamp(172+(N-2)*70,172,560),a=L.id++,b=L.id++;ground(x,260);const xe=x+260;
      L.pl.push({x:xe-60,y:GY,w:50,need:kk,id:a,on:false,c:0});L.hz.push({x:xe,y:GY+120,w:W,h:60,t:'pit'});
      L.dr.push({x:xe,y:GY,w:W,h:26,ids:[a,b],t:'bridge'});ground(xe+W,260);L.pl.push({x:xe+W+10,y:GY,w:50,need:kk,id:b,on:false,c:0});x=xe+W+260;},
    saws(n){ground(x,100+n*190+60);for(let i=0;i<n;i++)L.sw.push({x0:x+70+i*190,w:140,y:GY-20,r:20,p:2.1+i*.25,ph:i*.9,sx:0});x+=100+n*190+60;},
    end(){ground(x,380);L.ex={x:x+190,y:GY-90,w:64,h:90};x+=380;}
  };
  ground(-900,900);R.flat(340);L.sp={x:110,y:GY};L.cp.push({x:100,y:GY});
  LEVELS[li].f(R,{N,k,m,sec:()=>R.cp()});
  R.end();L.W=x;L.cp.forEach((c,i)=>c.i=i);return L;
}
const LEVELS=[
 {n:'Primeiros passos',h:'O fio prende todo mundo! PULAR pula · PUXAR joga o vizinho na sua direção · pise na cabeça dos outros',
  f:(r,c)=>{r.gaps(2,120);r.cp();r.wall(2);r.cp();r.gaps(2,135);}},
 {n:'Muro de lã',h:'Muros altos: empilhem e puxem · placas pesadas exigem vários em cima ao mesmo tempo',
  f:(r,c)=>{r.wall(Math.min(c.m,3));r.cp();r.door(c.k);r.cp();r.gaps(2,140);}},
 {n:'Ponte pesada',h:'A ponte só existe enquanto a placa está pressionada · quem segura a placa pode cruzar depois, quando alguém segurar a outra',
  f:(r,c)=>{r.bridge(c.k);r.cp();r.saws(2);r.cp();r.wall(c.m);}},
 {n:'Serras e portas',h:'Cuidado com o fio no meio do pulo: ele pode te puxar pra dentro da serra',
  f:(r,c)=>{r.saws(2);r.cp();r.door(c.k);r.cp();r.gaps(3,140);r.cp();r.bridge(c.k);}},
 {n:'O grande nó',h:'Tudo junto. Ninguém fica pra trás.',
  f:(r,c)=>{r.door(c.k);r.cp();r.wall(Math.min(4,c.m+0));r.cp();r.bridge(c.k);r.cp();r.saws(3);r.cp();r.gaps(3,140);r.cp();r.door(c.k);}}
];

function create(players){const N=Math.max(2,Math.min(8,players.length));
  const g={t:0,cd:2.5,ph:'play',phT:0,li:0,N,deaths:0,lt:0,fl:[],fx:[],cam:{x:0,y:GY-200,s:.9},tugAll:0,
    ps:players.slice(0,8).map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,ix:i,col:COL[i],x:0,y:0,vx:0,vy:0,alive:true,resp:0,inv:0,onG:false,coy:0,jb:0,jh:false,tugCd:0,face:1,safe:null,onP:null,lj:null,lt:null,th:false,dn:0,sq:0,ai:{t:0,jmp:0}}))};
  load(g,0);return g;}
function load(g,li){g.li=li;g.L=build(g.N,li);g.cpI=0;g.lt=0;g.tugAll=0;g.ph='play';reset(g);g.hint=LEVELS[li].h;g.hintT=9;}
function reset(g){const c=g.L.cp[g.cpI]||g.L.sp;g.ps.forEach((p,i)=>{p.alive=true;p.resp=0;p.inv=1;p.x=c.x+(i-g.N/2)*34;p.y=c.y;p.vx=p.vy=0;p.onG=true;p.onP=null;p.safe={x:p.x,y:p.y};});
  g.L.pl.forEach(p=>{p.on=false;p.c=0;});}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.6});}
function say(t){if(typeof narrate==='function')narrate(t);}
function solids(g){const s=g.L.R.slice();g.L.dr.forEach(d=>{const open=d.ids.some(id=>g.L.pl.find(p=>p.id===id).on);if(d.t==='door'?!open:open)s.push(d);});return s;}
function moveBy(p,S,dx,dy){const r=()=>({x:p.x-PW/2,y:p.y-PH,w:PW,h:PH});
  if(dx){p.x+=dx;const b=r();for(const s of S){if(hit(b,s)){if(dx>0)p.x=s.x-PW/2-.01;else p.x=s.x+s.w+PW/2+.01;p.vx=0;b.x=p.x-PW/2;}}}
  if(dy){p.y+=dy;const b=r();for(const s of S){if(hit(b,s)){if(dy>0){p.y=s.y;p.onG=true;p.vy=0;p.onP=null;}else{p.y=s.y+s.h+PH;p.vy=Math.max(0,p.vy);}b.y=p.y-PH;}}}}
function die(g,p,why){if(!p.alive||p.inv>0)return;p.alive=false;p.resp=2.3;g.deaths++;float(g,p.x,p.y-50,why,'#FF6A6A');snd('die');
  for(let i=0;i<14;i++)g.fx.push({x:p.x,y:p.y-16,vx:(Math.random()-.5)*340,vy:-Math.random()*320,t:.9,c:p.col});say('Ai!');}

function step(g,dt,inputs){g.t+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);g.fx=g.fx.filter(f=>(f.t-=dt)>0);g.fx.forEach(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=700*dt;});
  g.hintT=Math.max(0,(g.hintT||0)-dt);
  camStep(g,dt);
  if(g.ph==='end')return;
  if(g.cd>0){g.cd-=dt;return;}
  if(g.ph==='lvl'){g.phT+=dt;if(g.phT>3.4){if(g.li+1>=LEVELS.length){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);say('Vocês terminaram o jogo!');}else load(g,g.li+1);}return;}
  g.lt+=dt;const L=g.L;
  // saws
  L.sw.forEach(s=>{const ph=(g.t/s.p+s.ph)%1;s.sx=s.x0+(Math.sin(ph*Math.PI*2)*.5+.5)*s.w;});
  // entrada
  const IN=p=>{const c=!p.bot&&inputs&&inputs[p.id];const j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)?c.b:[],A=Array.isArray(b[0])?b[0]:[0,0],B=Array.isArray(b[1])?b[1]:[0,0];
    const o={ax:clamp((+j[0]||0)/100,-1,1),jump:false,jh:(A[0]|0)>(A[1]|0),tug:false,th:(B[0]|0)>(B[1]|0)};
    if(p.lj==null){p.lj=A[0]|0;p.lt=B[0]|0;}if((A[0]|0)>p.lj){p.lj=A[0]|0;o.jump=true;}if((B[0]|0)>p.lt){p.lt=B[0]|0;o.tug=true;}return o;};
  const S=solids(g);
  const alive=g.ps.filter(p=>p.alive);
  g.ps.forEach((p,pi)=>{
    if(!p.alive){p.resp-=dt;if(p.resp<=0)respawn(g,p);return;}
    p.inv=Math.max(0,p.inv-dt);p.tugCd=Math.max(0,p.tugCd-dt);p.coy=Math.max(0,p.coy-dt);p.jb=Math.max(0,p.jb-dt);
    let i=p.bot?botIn(g,p,dt):IN(p);p.th=i.th;
    if(Math.abs(i.ax)>.2)p.face=i.ax>0?1:-1;
    const tv=Math.abs(i.ax)>.15?i.ax*SPD:0,ac=(p.onG?2600:1500)*dt;p.vx+=clamp(tv-p.vx,-ac*(tv===0&&p.onG?1.5:1),ac);
    if(i.jump)p.jb=.12;if(p.onG)p.coy=.1;
    if(p.jb>0&&p.coy>0){p.vy=-JV;p.jb=0;p.coy=0;p.onG=false;p.onP=null;snd('jump');p.sq=-.25;}
    if(!i.jh&&p.vy<-260)p.vy*=Math.pow(.02,dt*3);
    if(i.tug&&p.tugCd<=0)tug(g,p);
    p.vy=Math.min(1500,p.vy+G*dt);
    const px=p.x,py=p.y;p.onG=false;
    moveBy(p,S,p.vx*dt,0);
    // cabeça dos outros como plataforma
    const feet0=p.y;moveBy(p,S,0,p.vy*dt);
    if(p.vy>=0&&!p.onG){for(const q of alive){if(q===p||!q.alive)continue;if(Math.abs(p.x-q.x)<PW*.8){const top=q.y-PH;if(feet0<=top+6&&p.y>=top){p.y=top;p.vy=0;p.onG=true;p.onP=q;break;}}}}
    if(p.onP&&!p.onG)p.onP=null;
    if(p.onP&&p.onP.alive){p.x+=p.onP.x-(p.onP.px===undefined?p.onP.x:p.onP.px);}
    if(p.onG&&p.sq<0){}
    p.px0=px;
  });
  g.ps.forEach(p=>{p.px=p.x;});
  // fio (corrente)
  for(let it=0;it<4;it++){const A=g.ps.filter(q=>q.alive);for(let a=0;a<A.length-1;a++){const p=A[a],q=A[a+1];
      let dx=q.x-p.x,dy=(q.y-PH/2)-(p.y-PH/2),d=Math.hypot(dx,dy);if(d<=LEN)continue;const ex=d-LEN,ux=dx/d,uy=dy/d;
      const wp=p.onG?3:1,wq=q.onG?3:1,sp=wq/(wp+wq),sq=wp/(wp+wq);
      moveBy(p,S,ux*ex*sp,uy*ex*sp);moveBy(q,S,-ux*ex*sq,-uy*ex*sq);
      const rv=(q.vx-p.vx)*ux+(q.vy-p.vy)*uy;if(rv>0){const j=rv*.5;p.vx+=ux*j*sp*2;p.vy+=uy*j*sp*2;q.vx-=ux*j*sq*2;q.vy-=uy*j*sq*2;}}}
  // placas
  L.pl.forEach(pl=>{let c=0;g.ps.forEach(p=>{if(p.alive&&p.x>pl.x-8&&p.x<pl.x+pl.w+8&&p.y<=pl.y+8&&p.y>pl.y-PH*4-10)c++;});
    const on=c>=pl.need;if(on!==pl.on&&on)snd('plate');pl.on=on;pl.c=c;});
  // perigos e queda
  g.ps.forEach(p=>{if(!p.alive)return;const b={x:p.x-PW/2+4,y:p.y-PH+4,w:PW-8,h:PH-6};
    if(p.y>YK){die(g,p,'CAIU!');return;}
    for(const s of L.sw){if(d2(s.sx,s.y,Math.max(b.x,Math.min(s.sx,b.x+b.w)),Math.max(b.y,Math.min(s.y,b.y+b.h)))<s.r-2){die(g,p,'SERRA!');return;}}
    if(p.onG&&p.inv<=0&&p.vy===0){p.sd=(p.sd||0)+dt;if(p.sd>.4){p.sd=0;p.safe={x:p.x,y:p.y};}}});
  // checkpoint
  const nc=L.cp[g.cpI+1];if(nc&&g.ps.some(p=>p.alive&&Math.abs(p.x-nc.x)<80&&Math.abs(p.y-nc.y)<120)){g.cpI++;float(g,nc.x,nc.y-120,'CHECKPOINT!','#7CFF6B');snd('cp');}
  // tudo morto: volta pro checkpoint
  if(g.ps.every(p=>!p.alive)){g.allDead=(g.allDead||0)+dt;if(g.allDead>1.2){g.allDead=0;reset(g);say('De novo!');}}else g.allDead=0;
  // todos segurando PUXAR por 2s: reinicia no checkpoint
  const hum=g.ps.filter(p=>!p.bot&&p.alive);if(hum.length&&hum.every(p=>p.th)){g.tugAll+=dt;if(g.tugAll>2){g.tugAll=0;reset(g);float(g,g.cam.x,g.cam.y-120,'REINICIOU NO CHECKPOINT','#fff');}}else g.tugAll=0;
  // saída
  const ex=L.ex;if(ex&&g.ps.every(p=>p.alive&&p.x>ex.x&&p.x<ex.x+ex.w&&p.y>ex.y&&p.y<=ex.y+ex.h+6)){g.ph='lvl';g.phT=0;g.lastT=g.lt;snd('win');if(typeof sWhistle==='function')sWhistle(2);say('Fase completa!');}
}
function tug(g,p){p.tugCd=TUG_CD;const A=g.ps.filter(q=>q.alive),i=A.indexOf(p);let any=false;
  [A[i-1],A[i+1]].forEach(n=>{if(!n)return;const dx=p.x-n.x,dy=(p.y-PH/2)-(n.y-PH/2),d=Math.hypot(dx,dy);if(d>LEN*1.35)return;any=true;const ux=dx/(d||1),uy=dy/(d||1);
    n.vx+=ux*560;n.vy=uy<-.35?-860:n.vy+uy*420-160;n.onG=false;n.onP=null;n.coy=0;});
  if(any){p.vx-=Math.sign(p.vx||p.face)*60;snd('tug');for(let k=0;k<6;k++)g.fx.push({x:p.x,y:p.y-18,vx:(Math.random()-.5)*200,vy:-Math.random()*160,t:.4,c:p.col});}}
function respawn(g,p){const t=g.ps.filter(q=>q.alive).sort((a,c)=>d2(a.x,a.y,p.x,p.y)-d2(c.x,c.y,p.x,p.y))[0];
  const s=t&&t.safe?t.safe:(g.L.cp[g.cpI]||g.L.sp);p.alive=true;p.x=s.x;p.y=s.y-8;p.vx=p.vy=0;p.inv=1.4;p.onP=null;snd('rev');}
function botIn(g,p,dt){const A=p.ai;A.t-=dt;const hum=g.ps.filter(q=>!q.bot&&q.alive),lead=hum[0]||g.ps.find(q=>q.alive&&q!==p);
  const o={ax:0,jump:false,jh:true,tug:false,th:false};if(!lead)return o;const dx=lead.x-p.x;
  if(Math.abs(dx)>50)o.ax=Math.sign(dx);
  const S=g.L.R,ahead={x:p.x+p.face*40,y:p.y-PH+4,w:10,h:PH-8};let wall=false;for(const s of S)if(hit(ahead,s))wall=true;
  const pit=!S.some(s=>s.t==='g'&&p.x+p.face*50>s.x&&p.x+p.face*50<s.x+s.w);
  if(p.onG&&((wall&&Math.abs(dx)>40)||(pit&&Math.abs(dx)>40)||(lead.y<p.y-60&&Math.abs(dx)<90&&A.t<=0))){o.jump=true;A.t=.5;}return o;}
function camStep(g,dt){const A=g.ps.filter(p=>p.alive);if(!A.length)return;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;A.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y-PH);y1=Math.max(y1,p.y);});
  const bw=x1-x0+620,bh=y1-y0+420,ts=clamp(Math.min(CW/bw,CH/bh),.42,1.05),tx=(x0+x1)/2,ty=Math.min((y0+y1)/2,GY-120),c=g.cam,k=1-Math.exp(-dt*3.2);
  c.s+=(ts-c.s)*k;c.x+=(tx-c.x)*k;c.y+=(ty-c.y)*k;}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='jump')tone(t,.1,'square',330,640,.04);
  else if(k==='tug'){noise(t,.15,'bandpass',900,1.5,.08,.02);tone(t,.15,'triangle',200,120,.08);}
  else if(k==='die'){tone(t,.25,'sawtooth',400,80,.09);}
  else if(k==='rev')[523,784].forEach((f,i)=>tone(t+i*.07,.1,'triangle',f,0,.07));
  else if(k==='plate'){tone(t,.12,'square',220,330,.08);noise(t,.08,'lowpass',500,.8,.1,.002);}
  else if(k==='cp')[659,880].forEach((f,i)=>tone(t+i*.08,.12,'triangle',f,0,.07));
  else if(k==='win')[523,659,784,1047,1319].forEach((f,i)=>tone(t+i*.1,.16,'triangle',f,0,.1));}

// ---------- desenho (pixel art) ----------
function tx(str,x,y,size,col,al,out){ctx.textAlign=al||'center';ctx.textBaseline='middle';ctx.font='700 '+size+'px Inter';ctx.lineJoin='round';ctx.lineWidth=Math.max(4,size/4);ctx.strokeStyle=out||'#1d1426';ctx.strokeText(str,x,y);ctx.fillStyle=col;ctx.fillText(str,x,y);}
function mmss(t){t=Math.floor(t);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');}
function render(g,dt,names){
  const top=6,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,nm=names||{};
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,9));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1d1426';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;
  ctx.save();ctx.beginPath();ctx.rect(0,0,CW,CH);ctx.clip();
  const L=g.L,c=g.cam,s=c.s,T=g.t,U=PX.U,rc=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  // céu em faixas + sol + nuvens + colinas em degraus
  PX.sky(ctx,CW,CH,['#2a1d4e','#5a2f7a','#a8487a','#e8806a','#ffc27a'],12);
  PX.circle(ctx,1230,300,84,'#ffd9a0',{fill:true,u:6});PX.circle(ctx,1230,300,66,'#fff0c8',{fill:true,u:6});
  for(let i=0;i<4;i++){const cx=((i*520-c.x*.06+T*8)%2200+2200)%2200-300;PX.draw(ctx,PX.deco('cloud'),cx,110+i*52+(i%2)*40,6,false,0,0);}
  const hl=[['#6a3f86',.12,.0035,70],['#7c4a86',.22,.0052,52],['#94587e',.34,.0075,40]];
  hl.forEach((h,l)=>{PX.hills(ctx,CW,CH*.63+l*62,h[0],x=>{const wx=(x-CW/2)/s+c.x*(1-h[1]*0)+c.x*h[1]*0;const w2=wx*(1-h[1])+c.x*h[1];return Math.sin(w2*h[2]+l*2)*h[3]+Math.sin(w2*h[2]*3.1+l)*h[3]*.3-(c.y-GY+120)*h[1]*s;},12,CH);});
  ctx.setTransform(DPR*k*s,0,0,DPR*k*s,DPR*(ox+k*(CW/2-c.x*s)),DPR*(oy+k*(CH*.68-c.y*s)));
  ctx.imageSmoothingEnabled=false;
  const vx0=c.x-CW/2/s-120,vx1=c.x+CW/2/s+120;
  // decoração de fundo (árvores/arbustos fixos no mundo)
  for(let wx=60;wx<L.W;wx+=170){const r=PX.rng(wx*13+g.li)();const on=L.R.find(q=>q.t==='g'&&wx>q.x+20&&wx<q.x+q.w-20);if(!on||wx<vx0||wx>vx1)continue;
    if(r<.3)PX.draw(ctx,PX.deco('tree'),wx,on.y,U,false,.5,1);else if(r<.55)PX.draw(ctx,PX.deco('bush'),wx,on.y,U,false,.5,1);else if(r<.7)PX.draw(ctx,PX.deco('flower'),wx,on.y,U,false,.5,1);else if(r<.8)PX.draw(ctx,PX.deco('mush'),wx,on.y,U,false,.5,1);}
  // terreno
  const S3=16*U;
  L.R.forEach(r=>{if(r.x+r.w<vx0||r.x>vx1)return;const wall=r.t==='w',dep=Math.min(r.h,wall?r.h:380);
    PX.tiles(ctx,wall?'stone':'dirt',r.x,r.y+S3,r.w,Math.max(0,dep-S3),vx0,vx1);PX.tiles(ctx,wall?'stonetop':'grass',r.x,r.y,r.w,S3,vx0,vx1);
    rc(r.x,r.y+S3,r.w,dep-S3>0?0:0,'#000');});
  // fossos: fundo escuro + espinhos
  L.hz.forEach(h=>{if(h.x+h.w<vx0||h.x>vx1)return;rc(h.x,GY,h.w,420,'#1d1426');for(let x=h.x;x<h.x+h.w;x+=16*U){ctx.save();ctx.beginPath();ctx.rect(h.x,0,h.w,3000);ctx.clip();PX.draw(ctx,PX.spikes(),x,h.y-12,U,false,0,0);ctx.restore();}});
  // pontes e portas
  L.dr.forEach(d=>{const open=d.ids.some(id=>L.pl.find(p=>p.id===id).on);
    if(d.t==='bridge'){ctx.save();ctx.globalAlpha=open?1:(Math.sin(T*6)>0?.3:.18);ctx.beginPath();ctx.rect(d.x,d.y-4,d.w,d.h+8);ctx.clip();const im=PX.tile('plank');for(let x=d.x;x<d.x+d.w;x+=S3)ctx.drawImage(im,0,0,16,9,x,d.y,S3,27);ctx.restore();
      if(!open){ctx.fillStyle='#ffd9a0';for(let x=d.x;x<d.x+d.w;x+=U*6)ctx.fillRect(x,d.y+12,U,U);}}
    else if(!open){ctx.save();ctx.beginPath();ctx.rect(d.x,d.y,d.w,d.h);ctx.clip();const im=PX.tile('door');for(let y=d.y;y<d.y+d.h;y+=S3)ctx.drawImage(im,3,0,9,16,d.x,y,d.w,S3);ctx.restore();rc(d.x-U,d.y,d.w+2*U,U*3,'#d8dcf0');rc(d.x-U,d.y+U*3,d.w+2*U,U,'#5a5a78');
      rc(d.x+d.w/2-U,d.y+d.h/2-U*2,U*2,U*3,'#ffd43b');rc(d.x+d.w/2-U,d.y+d.h/2-U*3,U*2,U,'#ffd43b');}
    else{ctx.fillStyle='rgba(255,233,168,.55)';for(let y=d.y;y<d.y+d.h;y+=U*6){ctx.fillRect(d.x,y,U,U*3);ctx.fillRect(d.x+d.w-U,y,U,U*3);}rc(d.x-U,d.y,d.w+2*U,U*2,'#d8dcf0');}});
  // placas
  L.pl.forEach(p=>{const f=p.on?U:U*3;rc(p.x-U*2,p.y-U,p.w+U*4,U*2,'#2b1d3c');rc(p.x-U*2,p.y-U,p.w+U*4,U,'#4a3a66');rc(p.x,p.y-f-U,p.w,f+U,p.on?'#46b83a':'#c4561c');rc(p.x,p.y-f-U,p.w,U,p.on?'#9cff7a':'#ff9a58');
    for(let x=p.x+U*2;x<p.x+p.w-U;x+=U*4)rc(x,p.y-f,U,U,p.on?'#2f8a2e':'#8a3a10');
    tx(p.c+'/'+p.need,p.x+p.w/2,p.y-U*14,22,p.on?'#9cff7a':'#fff');});
  // dicas no mundo
  L.tx.forEach(t=>tx(t.s,t.x,t.y,18,'#ffe9c8'));
  // checkpoints: mastro + bandeirinha
  L.cp.forEach((cp,i)=>{if(i===0)return;const on=i<=g.cpI,w=((T*4+i)|0)%2;rc(cp.x,cp.y-U*26,U*2,U*26,'#d8d0c0');rc(cp.x+U,cp.y-U*26,U,U*26,'#9a90a8');rc(cp.x-U,cp.y-U*28,U*4,U*2,'#ffd43b');
    const col=on?'#7cff6b':'#8a8aa0',dk=on?'#3fa83a':'#5e5e74';for(let r=0;r<5;r++){const wv=on?w*(r%2?1:-1)*U/3|0:0;rc(cp.x+U*2,cp.y-U*25+r*U*2,U*(9-r*2)+wv,U*2,r%2?dk:col);}
    rc(cp.x-U*2,cp.y-U,U*6,U,'rgba(0,0,0,.3)');});
  // saída: portal
  if(L.ex){const e=L.ex,all=g.ps.filter(p=>p.alive&&p.x>e.x&&p.x<e.x+e.w).length;
    rc(e.x-U*3,e.y-U*3,e.w+U*6,e.h+U*3,'#2b1d3c');rc(e.x-U*2,e.y-U*2,e.w+U*4,e.h+U*2,'#5a3a6a');rc(e.x-U*2,e.y-U*2,e.w+U*4,U,'#8a64a0');
    for(let j=0;j<e.h;j+=U)for(let i=0;i<e.w;i+=U){const v=(i/U+j/U+((T*5)|0))%6;ctx.fillStyle=v===0?'#ffffff':v<3?'#ffe9a8':'#ffd079';ctx.fillRect(e.x+i,e.y+j,U,U);}
    rc(e.x,e.y,e.w,U,'#5a3a6a');rc(e.x,e.y,U*2,U*2,'#5a3a6a');rc(e.x+e.w-U*2,e.y,U*2,U*2,'#5a3a6a');
    tx(all+'/'+g.N,e.x+e.w/2,e.y-U*8,24,all===g.N?'#9cff7a':'#fff');}
  // serras
  L.sw.forEach(sw=>{if(sw.sx<vx0||sw.sx>vx1)return;rc(sw.x0-U,sw.y+sw.r-U,sw.w+U*2,U,'#2b1d3c');PX.draw(ctx,PX.saw(((T*14)|0)&1),sw.sx,sw.y,U,false);});
  // fio (corrente de quadradinhos)
  const A=g.ps.filter(p=>p.alive);
  for(let i=0;i<A.length-1;i++){const p=A[i],q=A[i+1],ax=p.x,ay=p.y-PH/2,bx=q.x,by=q.y-PH/2,d=Math.hypot(bx-ax,by-ay),sag=Math.min(34,Math.max(0,(LEN-d)*.3)),mx=(ax+bx)/2,my=(ay+by)/2+sag*2,n=Math.max(6,Math.ceil(d/U/1.6));
    let last='';for(let j=0;j<=n;j++){const t=j/n,x=(1-t)*(1-t)*ax+2*(1-t)*t*mx+t*t*bx,y=(1-t)*(1-t)*ay+2*(1-t)*t*my+t*t*by,px=Math.round(x/U)*U,py=Math.round(y/U)*U,key=px+','+py;if(key===last)continue;last=key;
      const col=t<.5?p.col:q.col;rc(px-U,py-U,U*2,U*2,PX.shade(col,.55));rc(px-U,py-U,U*2-U/3|0,U*2-U/3|0,col);}}
  // bichinhos
  g.ps.forEach(p=>{if(!p.alive)return;const x=Math.round(p.x),y=Math.round(p.y);if(p.inv>0&&Math.sin(T*30)>0)ctx.globalAlpha=.45;
    rc(x-U*5,y-U,U*10,U,'rgba(0,0,0,.28)');
    const fr=!p.onG?'jump':Math.abs(p.vx)>30?(((T*10+p.ix)|0)%2?'w1':'w2'):'idle',bob=p.onG&&fr==='idle'&&(((T*2+p.ix)|0)%2)?U:0;
    PX.draw(ctx,PX.creature(p.col,fr),x,y+bob*0,U,p.face<0,.5,1);ctx.globalAlpha=1;
    ctx.font='700 14px Inter';const tw=ctx.measureText(p._nm).width+14;PX.panel(ctx,x-tw/2,y-PH-30,tw,22,{fill:'#1d1426',border:'#000',u:2,bevel:false,shadow:false});ctx.fillStyle=p.col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p._nm,x,y-PH-19);
    if(p.tugCd>0){rc(x-U*4,y+U*2,U*8,U,'#2b1d3c');rc(x-U*4,y+U*2,U*8*(1-p.tugCd/TUG_CD),U,'#ff8a4d');}});
  g.fx.forEach(f=>{ctx.globalAlpha=clamp(f.t/.5,0,1);rc(Math.round(f.x/U)*U,Math.round(f.y/U)*U,U*2,U*2,f.c);ctx.globalAlpha=1;});
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);tx(f.txt,f.x,f.y-(1.6-f.t)*30,30,f.col);ctx.globalAlpha=1;});
  ctx.restore();
  // HUD (pixel)
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;const U3=3;
  PX.panel(ctx,CW/2-340,8,680,58,{fill:'#2b1d3c',border:'#0f0a18'});tx('FASE '+(g.li+1)+' · '+LEVELS[g.li].n.toUpperCase(),CW/2,29,26,'#ffd43b');
  PX.draw(ctx,PX.icon('skull'),CW/2-190,50,U3,false,.5,.5);tx(String(g.deaths),CW/2-168,50,17,'#fff','left');PX.draw(ctx,PX.icon('clock'),CW/2-60,50,U3,false,.5,.5);tx(mmss(g.lt),CW/2-38,50,17,'#ffe9a8','left');
  PX.draw(ctx,PX.icon('yarn','#ff6b6b'),CW/2+68,50,2,false,.5,.5);tx(g.N+' JOGADORES',CW/2+86,50,17,'#c9b8e8','left');
  if(g.hintT>0&&g.cd<=0){ctx.globalAlpha=clamp(g.hintT/1.2,0,1);ctx.font='700 20px Inter';const w=Math.min(CW-80,ctx.measureText(g.hint).width+50);PX.panel(ctx,CW/2-w/2,CH-78,w,46,{fill:'#2b1d3c'});tx(g.hint,CW/2,CH-55,20,'#fff');ctx.globalAlpha=1;}
  if(g.cd>0){tx('FASE 1 · '+LEVELS[0].n.toUpperCase(),CW/2,CH/2,60,'#fff');}
  if(g.ph==='lvl'){PX.panel(ctx,CW/2-360,CH/2-100,720,200,{fill:'#2b1d3c'});tx('FASE COMPLETA!',CW/2,CH/2-40,58,'#7cff6b');PX.draw(ctx,PX.icon('skull'),CW/2-90,CH/2+40,4,false,.5,.5);tx(String(g.deaths),CW/2-60,CH/2+40,30,'#fff','left');PX.draw(ctx,PX.icon('clock'),CW/2+50,CH/2+40,4,false,.5,.5);tx(mmss(g.lastT||0),CW/2+82,CH/2+40,30,'#ffe9a8','left');}
  if(g.ph==='end'){rc(0,0,CW,CH,'rgba(10,6,20,.7)');PX.panel(ctx,CW/2-520,CH/2-150,1040,300,{fill:'#2b1d3c'});tx('VOCÊS DESEMBARAÇARAM TUDO!',CW/2,CH/2-50,52,'#ffd43b');tx(g.deaths+' quedas no total',CW/2,CH/2+50,34,'#fff');for(let i=0;i<5;i++)PX.draw(ctx,PX.icon('star'),CW/2-120+i*60,CH/2+110,5,false,.5,.5);}
}
function rank(g){const done=g.ph==='end'?LEVELS.length:g.li;return g.ps.map(p=>Object.assign(p,{score:done,deaths:g.deaths}));}
function cx(g){const pl={};g.ps.forEach(p=>{if(p.bot)return;pl[p.id]={l:p.alive?'🧶 PULAR · PUXAR':'💀 voltando…',c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ph==='end'?'Fim! ☠ '+g.deaths:'Fase '+(g.li+1)+'/'+LEVELS.length+' · ☠ '+g.deaths};}
window.Fio={create,step,render,rank,cx,BTNS:[{l:'PULAR',c:'#7CFF6B'},{l:'PUXAR',c:'#FF8A3D',cd:TUG_CD}],_build:build,_load:load,_reset:reset,LEVELS};
})();
