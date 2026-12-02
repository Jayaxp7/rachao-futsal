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
function reset(g){const c=g.L.cp[g.cpI]||g.L.sp;g.ps.forEach((p,i)=>{p.alive=true;p.resp=0;p.inv=1;p.x=c.x+(i-g.N/2)*6;p.y=c.y;p.vx=p.vy=0;p.onG=true;p.onP=null;p.safe={x:p.x,y:p.y};});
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

// ---------- desenho ----------
function render(g,dt,names){
  const top=6,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,nm=names||{};
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,9));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1a1410';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;
  ctx.save();ctx.beginPath();ctx.rect(0,0,CW,CH);ctx.clip();
  const L=g.L,c=g.cam,s=c.s,T=g.t;
  const R=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  // céu de entardecer
  const gr=ctx.createLinearGradient(0,0,0,CH);gr.addColorStop(0,'#3a2a5a');gr.addColorStop(.55,'#8a5a7a');gr.addColorStop(1,'#d89a7a');ctx.fillStyle=gr;ctx.fillRect(0,0,CW,CH);
  // colinas de tecido (parallax)
  for(let l=0;l<3;l++){const par=.15+l*.15,col=['#5a4478','#6a4a70','#7a5068'][l];ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,CH);
    for(let x=0;x<=CW;x+=40){const wx=x/s*0+ (x-CW/2)/s+c.x;const h=Math.sin(wx*.0035*(l+1)+l*2)*60+Math.sin(wx*.011+l)*18;ctx.lineTo(x,CH*.62+l*70-h*(1-l*.2)-(c.y-GY+200)*par*s);}ctx.lineTo(CW,CH);ctx.fill();}
  ctx.setTransform(DPR*k*s,0,0,DPR*k*s,DPR*(ox+k*(CW/2-c.x*s)),DPR*(oy+k*(CH*.68-c.y*s)));
  const X=wx=>wx; // mundo
  // chão: tecido remendado
  L.R.forEach(r=>{if(r.x+r.w<c.x-CW/s||r.x>c.x+CW/s)return;
    const wall=r.t==='w';R(r.x,r.y,r.w,r.h,wall?'#7a4a8a':'#6a4a32');R(r.x,r.y,r.w,12,wall?'#a86ac0':'#5aa03a');
    for(let x=r.x+8;x<r.x+r.w-8;x+=26){R(x,r.y+22,14,3,'rgba(255,255,255,.22)');}
    for(let y=r.y+40;y<Math.min(r.y+r.h,GY+160);y+=34)for(let x=r.x+((y/34|0)%2?14:0);x<r.x+r.w-12;x+=52){R(x,y,24,3,'rgba(255,255,255,.14)');}
    R(r.x,r.y+12,3,Math.min(r.h,200),'rgba(0,0,0,.18)');});
  // espinhos nos fossos
  L.hz.forEach(h=>{ctx.fillStyle='#3a2a2a';ctx.fillRect(h.x,h.y,h.w,h.h+300);ctx.fillStyle='#d8d0e8';for(let x=h.x;x<h.x+h.w;x+=22){ctx.beginPath();ctx.moveTo(x,h.y+30);ctx.lineTo(x+11,h.y-6);ctx.lineTo(x+22,h.y+30);ctx.fill();}});
  // pontes e portas
  L.dr.forEach(d=>{const open=d.ids.some(id=>L.pl.find(p=>p.id===id).on);
    if(d.t==='bridge'){const col=L.pl.find(p=>p.id===d.ids[0]).c;ctx.globalAlpha=open?1:.28;for(let x=d.x;x<d.x+d.w;x+=30){R(x+1,d.y,28,d.h,'#b8783a');R(x+1,d.y,28,5,'#d89a58');R(x+3,d.y+10,24,3,'#8a5420');}ctx.globalAlpha=1;void col;}
    else if(!open){R(d.x,d.y,d.w,d.h,'#8a5a30');for(let y=d.y+10;y<d.y+d.h;y+=30)R(d.x,y,d.w,4,'#5a3a1c');R(d.x-4,d.y,d.w+8,10,'#d8b86a');ctx.fillStyle='#ff6b6b';ctx.beginPath();ctx.arc(d.x+d.w/2,d.y+d.h/2,7,0,7);ctx.fill();}
    else{ctx.globalAlpha=.25;R(d.x,d.y,d.w,d.h,'#8a5a30');ctx.globalAlpha=1;R(d.x-4,d.y,d.w+8,6,'#d8b86a');}});
  // placas
  L.pl.forEach(p=>{const f=p.on?3:9;R(p.x-4,p.y-2,p.w+8,6,'#3a2a2a');R(p.x,p.y-f,p.w,f,p.on?'#7CFF6B':'#ff8a4d');R(p.x,p.y-f,p.w,3,'rgba(255,255,255,.5)');
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 20px Inter';ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.6)';const t=p.c+'/'+p.need;ctx.strokeText(t,p.x+p.w/2,p.y-26);ctx.fillStyle=p.on?'#7CFF6B':'#fff';ctx.fillText(t,p.x+p.w/2,p.y-26);});
  // dicas no mundo
  L.tx.forEach(t=>{ctx.textAlign='center';ctx.font='800 18px Inter';ctx.fillStyle='rgba(255,255,255,.65)';ctx.fillText(t.s,t.x,t.y);});
  // checkpoints
  L.cp.forEach((cp,i)=>{if(i===0)return;const on=i<=g.cpI;R(cp.x,cp.y-70,4,70,'#d8d0c0');ctx.fillStyle=on?'#7CFF6B':'#aaa';ctx.beginPath();ctx.moveTo(cp.x+4,cp.y-70);ctx.lineTo(cp.x+36,cp.y-58+Math.sin(T*4+i)*3);ctx.lineTo(cp.x+4,cp.y-46);ctx.fill();});
  // saída
  if(L.ex){const e=L.ex,all=g.ps.filter(p=>p.alive&&p.x>e.x&&p.x<e.x+e.w).length;R(e.x-8,e.y-10,e.w+16,e.h+10,'#5a3a6a');R(e.x,e.y,e.w,e.h,'#ffe9a8');ctx.fillStyle='rgba(255,233,168,.25)';ctx.beginPath();ctx.arc(e.x+e.w/2,e.y+e.h/2,70+Math.sin(T*3)*6,0,7);ctx.fill();
    ctx.textAlign='center';ctx.font='800 20px Inter';ctx.fillStyle='#fff';ctx.fillText(all+'/'+g.N,e.x+e.w/2,e.y-24);}
  // serras
  L.sw.forEach(sw=>{R(sw.x0-4,sw.y+sw.r-4,sw.w+8,6,'rgba(0,0,0,.25)');ctx.save();ctx.translate(sw.sx,sw.y);ctx.rotate(T*9);ctx.fillStyle='#d8d8e8';ctx.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2;ctx.lineTo(Math.cos(a)*sw.r,Math.sin(a)*sw.r);ctx.lineTo(Math.cos(a+.16)*(sw.r*.7),Math.sin(a+.16)*(sw.r*.7));}ctx.fill();ctx.fillStyle='#8a8aa0';ctx.beginPath();ctx.arc(0,0,6,0,7);ctx.fill();ctx.restore();});
  // fio
  const A=g.ps.filter(p=>p.alive);ctx.lineCap='round';
  for(let i=0;i<A.length-1;i++){const p=A[i],q=A[i+1],ax=p.x,ay=p.y-PH/2,bx=q.x,by=q.y-PH/2,d=Math.hypot(bx-ax,by-ay),sag=Math.min(34,Math.max(0,(LEN-d)*.3)),mx=(ax+bx)/2,my=(ay+by)/2+sag,tense=d>LEN*.97;
    ctx.lineWidth=tense?5:4;ctx.strokeStyle=p.col;ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(mx,my,(ax+bx)/2,(ay+by)/2+sag*.5);ctx.stroke();ctx.strokeStyle=q.col;ctx.beginPath();ctx.moveTo((ax+bx)/2,(ay+by)/2+sag*.5);ctx.quadraticCurveTo(mx,my,bx,by);ctx.stroke();}
  // bichinhos
  g.ps.forEach(p=>{if(!p.alive){return;}const x=p.x,y=p.y,r=15,ph=Math.sin(T*10+p.ix)*(Math.abs(p.vx)>20&&p.onG?2:0);
    if(p.inv>0&&Math.sin(T*30)>0)ctx.globalAlpha=.45;
    ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x,y+1,r,4,0,0,7);ctx.fill();
    const sq=p.onG?1:1+Math.min(.18,Math.abs(p.vy)/6000),cy=y-r-2+ph*.2;
    ctx.save();ctx.translate(x,cy);ctx.scale(1/sq,sq);
    ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(0,0,r+1,0,7);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=2;ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;for(let i=-1;i<=1;i++){ctx.beginPath();ctx.arc(i*5,0,r-3,-1,1.3);ctx.stroke();}
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(p.face*5-4,-3,4,0,7);ctx.arc(p.face*5+5,-3,4,0,7);ctx.fill();ctx.fillStyle='#222';ctx.beginPath();ctx.arc(p.face*7-4,-3,2,0,7);ctx.arc(p.face*7+5,-3,2,0,7);ctx.fill();
    ctx.restore();R(x-9,y-3,6,4,'#222');R(x+3,y-3,6,4,'#222');ctx.globalAlpha=1;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 15px Inter';const tw=ctx.measureText(p._nm).width+10;R(x-tw/2,y-PH-22,tw,18,'rgba(0,0,0,.6)');ctx.fillStyle=p.col;ctx.fillText(p._nm,x,y-PH-13);
    if(p.tugCd>0){R(x-12,y+6,24*(1-p.tugCd/TUG_CD),3,'#ff8a4d');}});
  g.fx.forEach(f=>{ctx.globalAlpha=clamp(f.t/.5,0,1);R(f.x-3,f.y-3,6,6,f.c);ctx.globalAlpha=1;});
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='34px Bungee, Inter';ctx.lineWidth=7;ctx.strokeStyle='rgba(0,0,0,.65)';const y=f.y-(1.6-f.t)*30;ctx.strokeText(f.txt,f.x,y);ctx.fillStyle=f.col;ctx.fillText(f.txt,f.x,y);ctx.globalAlpha=1;});
  ctx.restore();
  // HUD
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);const R2=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
  R2(CW/2-330,8,660,52,'rgba(0,0,0,.65)');ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='24px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText('FASE '+(g.li+1)+' · '+LEVELS[g.li].n.toUpperCase(),CW/2,26);
  const tm=Math.floor(g.lt);ctx.font='15px Bungee, Inter';ctx.fillStyle='#ffd9a8';ctx.fillText('☠ '+g.deaths+'   ⏱ '+Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0')+'   '+g.N+' JOGADORES',CW/2,48);
  if(g.hintT>0&&g.cd<=0){ctx.globalAlpha=clamp(g.hintT/1.2,0,1);ctx.font='19px Bungee, Inter';const w=Math.min(CW-80,ctx.measureText(g.hint).width+40);R2(CW/2-w/2,CH-70,w,40,'rgba(0,0,0,.65)');ctx.fillStyle='#fff';ctx.fillText(g.hint,CW/2,CH-50);ctx.globalAlpha=1;}
  if(g.cd>0){ctx.font='60px Bungee, Inter';ctx.lineWidth=10;ctx.strokeStyle='rgba(0,0,0,.6)';const t='FASE 1 · '+LEVELS[0].n.toUpperCase();ctx.strokeText(t,CW/2,CH/2);ctx.fillStyle='#fff';ctx.fillText(t,CW/2,CH/2);}
  if(g.ph==='lvl'){R2(0,CH/2-80,CW,160,'rgba(0,0,0,.6)');ctx.font='54px Bungee, Inter';ctx.fillStyle='#7CFF6B';ctx.fillText('FASE COMPLETA!',CW/2,CH/2-20);ctx.font='26px Bungee, Inter';ctx.fillStyle='#fff';const tm2=Math.floor(g.lastT||0);ctx.fillText('☠ '+g.deaths+'   ⏱ '+Math.floor(tm2/60)+':'+String(tm2%60).padStart(2,'0'),CW/2,CH/2+40);}
  if(g.ph==='end'){R2(0,0,CW,CH,'rgba(0,0,0,.6)');ctx.font='64px Bungee, Inter';ctx.fillStyle='#FFD43B';ctx.fillText('VOCÊS DESEMBARAÇARAM TUDO!',CW/2,CH/2-20);ctx.font='32px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText('☠ '+g.deaths+' quedas no total',CW/2,CH/2+50);}
}
function rank(g){const done=g.ph==='end'?LEVELS.length:g.li;return g.ps.map(p=>Object.assign(p,{score:done,deaths:g.deaths}));}
function cx(g){const pl={};g.ps.forEach(p=>{if(p.bot)return;pl[p.id]={l:p.alive?'🧶 PULAR · PUXAR':'💀 voltando…',c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ph==='end'?'Fim! ☠ '+g.deaths:'Fase '+(g.li+1)+'/'+LEVELS.length+' · ☠ '+g.deaths};}
window.Fio={create,step,render,rank,cx,BTNS:[{l:'PULAR',c:'#7CFF6B'},{l:'PUXAR',c:'#FF8A3D',cd:TUG_CD}],_build:build,LEVELS};
})();
