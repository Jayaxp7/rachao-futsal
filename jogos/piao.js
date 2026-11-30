// ===== Pião =====
// Jogo de TV, até 4 (vagas viram bots). Cada um segura GIRAR pra enrolar a cordinha e solta pra lançar o pião na roda (o joystick mira).
// Rodando: o joystick inclina o pião e TRANCO dá uma investida. Batida tira giro; quem parar de girar ou sair da roda perde.
// Último rodando ganha a rodada. Quem fizer 3 ganha. Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, sWhistle, AC.
'use strict';
(function(){
const CW=1600,CH=900,CX=800,CY=480,RR=300,PR=34,WIN=3,MAXR=7,LT=10;
const PC=['#FFD43B','#4DA3FF','#FF5A5A','#7CFF6B'],HA=[Math.PI*3/4,-Math.PI/4,-Math.PI*3/4,Math.PI/4];
const d2=(a,b,c,d)=>Math.hypot(a-c,b-d);
function create(players){const g={t:0,cd:3,ph:'launch',phT:0,round:1,fl:[],fx:[],pt:[]};
  g.ps=players.slice(0,4).map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,ix:i,col:PC[i],pts:0,lp:null,lr:null,lt:null,ai:{t:0,c:0}}));
  newRound(g);return g;}
function newRound(g){g.ph='launch';g.phT=0;g.win=-1;g.ps.forEach(p=>{const a=HA[p.ix];Object.assign(p,{st:'hand',x:CX+Math.cos(a)*(RR+100),y:CY+Math.sin(a)*(RR+100),vx:0,vy:0,spin:0,ang:Math.random()*6,aim:a+Math.PI,dcd:0,fallT:0,cord:0,out:false,tf:0});
  p.ai.t=1+Math.random()*2.5;p.ai.pw=.65+Math.random()*.35;p.ai.c=0;});}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.4});}
function say(t){if(typeof narrate==='function')narrate(t);}
function launch(g,p,pw){const a=HA[p.ix],inn=a+Math.PI;let d=Math.atan2(Math.sin(p.aim-inn),Math.cos(p.aim-inn));d=clamp(d,-1.2,1.2);const ang=inn+d;
  p.st='spin';p.x=CX+Math.cos(a)*(RR-40);p.y=CY+Math.sin(a)*(RR-40);const sp=160+pw*260;p.vx=Math.cos(ang)*sp;p.vy=Math.sin(ang)*sp;p.spin=45+pw*55;p.cord=.35;snd('launch');
  for(let i=0;i<8;i++)g.fx.push({x:p.x,y:p.y+10,vx:(Math.random()-.5)*200,vy:-Math.random()*120,t:.5,c:'#d8ac7c'});}
function fall(g,p,why){if(p.st!=='spin')return;p.st='down';p.fallT=0;p.tf=g.t;p.vx*=.3;p.vy*=.3;float(g,p.x,p.y-50,why,'#FF8A8A');snd('fall');}
function spinning(g){return g.ps.filter(p=>p.st==='spin');}

function step(g,dt,inputs){g.t+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);g.fx=g.fx.filter(f=>(f.t-=dt)>0);g.fx.forEach(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=300*dt;});
  if(g.ph==='end')return;
  const IN=p=>{const c=!p.bot&&inputs&&inputs[p.id];const j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)?c.b:[],B=i=>Array.isArray(b[i])?b[i]:[0,0,0];
    const a=B(0),r=B(1),o={jx:clamp((+j[0]||0)/100,-1,1),jy:clamp((+j[1]||0)/100,-1,1),rel:false,ms:+a[2]||0,dash:false};
    if(p.lp==null){p.lp=a[0]|0;p.lr=a[1]|0;p.lt=r[0]|0;}if((a[0]|0)>p.lp)p.lp=a[0]|0;if((a[1]|0)>p.lr){p.lr=a[1]|0;o.rel=true;}if((r[0]|0)>p.lt){p.lt=r[0]|0;o.dash=true;}return o;};
  const ins=g.ps.map(p=>p.bot?null:IN(p));
  if(g.cd>0){g.cd-=dt;if(g.cd<=0)say('Enrola a cordinha!');return;}
  g.phT+=dt;
  if(g.ph==='rend'){if(g.phT>2.8){if(g.ps.some(p=>p.pts>=WIN)||g.round>=MAXR){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);const w=rank(g)[0];say(w.name+' é o rei do pião!');}else{g.round++;newRound(g);g.cd=2;}}return;}
  // ---- lançar
  g.ps.forEach(p=>{if(p.st!=='hand')return;
    if(p.bot){p.ai.t-=dt;p.aim=HA[p.ix]+Math.PI+(Math.random()-.5)*.02;if(p.ai.t<=0){p.aim=HA[p.ix]+Math.PI+(Math.random()-.5)*.8;launch(g,p,p.ai.pw);}}
    else{const i=ins[p.ix];if(Math.hypot(i.jx,i.jy)>.3)p.aim=Math.atan2(i.jy,i.jx);if(i.rel)launch(g,p,clamp(i.ms/1000,.2,1));else if(g.phT>LT)launch(g,p,.5);}});
  if(g.ph==='launch'&&g.ps.every(p=>p.st!=='hand')){g.ph='spin';say('Rodando!');}
  // ---- rodando
  g.ps.forEach(p=>{p.cord=Math.max(0,p.cord-dt);p.dcd=Math.max(0,p.dcd-dt);
    if(p.st==='down'){p.fallT+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-3*dt);p.vy*=Math.exp(-3*dt);return;}
    if(p.st!=='spin')return;
    let ax=0,ay=0;const en=spinning(g).filter(q=>q!==p);
    if(p.bot){const A=p.ai;const dc=d2(p.x,p.y,CX,CY);let tx=CX,ty=CY;
      if(en.length&&dc<RR*.75){const q=en.slice().sort((a,c)=>d2(p.x,p.y,a.x,a.y)-d2(p.x,p.y,c.x,c.y))[0];tx=q.x;ty=q.y;
        if(p.dcd<=0&&d2(p.x,p.y,q.x,q.y)<190&&Math.random()<dt*1.6)dash(g,p,Math.atan2(q.y-p.y,q.x-p.x));}
      const m=Math.hypot(tx-p.x,ty-p.y)||1;ax=(tx-p.x)/m*.8;ay=(ty-p.y)/m*.8;}
    else{const i=ins[p.ix];ax=i.jx;ay=i.jy;if(i.dash&&p.dcd<=0){let a=Math.hypot(ax,ay)>.3?Math.atan2(ay,ax):null;
        if(a==null){const q=en.slice().sort((a,c)=>d2(p.x,p.y,a.x,a.y)-d2(p.x,p.y,c.x,c.y))[0];a=q?Math.atan2(q.y-p.y,q.x-p.x):Math.atan2(CY-p.y,CX-p.x);}dash(g,p,a);}}
    const dc=d2(p.x,p.y,CX,CY);ax+=(CX-p.x)/RR*.35;ay+=(CY-p.y)/RR*.35;
    p.vx+=ax*340*dt;p.vy+=ay*340*dt;p.vx*=Math.exp(-.6*dt);p.vy*=Math.exp(-.6*dt);const v=Math.hypot(p.vx,p.vy);if(v>460){p.vx*=460/v;p.vy*=460/v;}
    // giro bambo: anda sozinho quando tá fraco
    const wob=clamp(1-p.spin/60,0,1);p.vx+=Math.cos(g.t*3+p.ix)*wob*120*dt;p.vy+=Math.sin(g.t*3+p.ix)*wob*120*dt;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.spin-=3.2*dt;p.ang+=(p.spin/100)*30*dt;
    if(p.spin<=0){p.spin=0;fall(g,p,'PAROU!');}
    else if(dc>RR+PR*.6){p.out=true;fall(g,p,'FORA!');}});
  // batidas
  const S=spinning(g);for(let a=0;a<S.length;a++)for(let c=a+1;c<S.length;c++){const A=S[a],B=S[c],dx=B.x-A.x,dy=B.y-A.y,D=Math.hypot(dx,dy);if(D>=PR*2||D===0)continue;
    const nx=dx/D,ny=dy/D,ov=PR*2-D;A.x-=nx*ov/2;A.y-=ny*ov/2;B.x+=nx*ov/2;B.y+=ny*ov/2;
    const aA=Math.max(0,A.vx*nx+A.vy*ny),aB=Math.max(0,-(B.vx*nx+B.vy*ny)),vr=(A.vx-B.vx)*nx+(A.vy-B.vy)*ny;if(vr<=0)continue;
    const mA=1+A.spin/80,mB=1+B.spin/80,J=1.7*vr/(1/mA+1/mB)+120;A.vx-=J/mA*nx;A.vy-=J/mA*ny;B.vx+=J/mB*nx;B.vy+=J/mB*ny;
    const dmg=6+vr*.03;A.spin-=dmg*(.35+.65*aB/(aA+aB+1));B.spin-=dmg*(.35+.65*aA/(aA+aB+1));
    snd('hit',vr);for(let i=0;i<8;i++)g.fx.push({x:A.x+nx*PR,y:A.y+ny*PR,vx:(Math.random()-.5)*300,vy:(Math.random()-.5)*300,t:.35,c:i%2?'#fff':'#ffd34a'});
    if(vr>320)float(g,(A.x+B.x)/2,(A.y+B.y)/2-50,'PÁ!','#fff');}
  if(g.ph==='spin'){const s=spinning(g);if(s.length<=1){const w=s[0]||g.ps.slice().sort((a,c)=>c.tf-a.tf)[0];g.win=w.ix;w.pts++;g.ph='rend';g.phT=0;if(typeof sWhistle==='function')sWhistle(2);say('Rodada de '+w.name+'!');}}
}
function dash(g,p,a){p.vx+=Math.cos(a)*420;p.vy+=Math.sin(a)*420;p.spin-=3;p.dcd=1.2;snd('dash');}
let lh=0;
function snd(k,v){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='hit'){if(t-lh<.05)return;lh=t;tone(t,.05,'square',1600+Math.random()*600,0,clamp((v||200)/1500,.05,.16));noise(t,.06,'highpass',2500,.7,.1,.001);}
  else if(k==='launch'){noise(t,.25,'bandpass',800,2,.08,.05);tone(t,.25,'sawtooth',200,500,.04);}
  else if(k==='dash')noise(t,.12,'bandpass',1200,1.2,.07,.02);
  else if(k==='fall'){tone(t,.3,'triangle',400,120,.08);noise(t+.2,.1,'lowpass',600,.8,.1,.002);}}

// ---------- desenho ----------
function top(R,p,t){const x=p.x,y=p.y,c=p.col;
  if(p.st==='down'){// deitado: corpo de lado
    const a=(p.ix%2?1:-1)*(.15+Math.min(1,p.fallT*4)*.35);ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a);
    R(-30,14,60,8,'rgba(0,0,0,.25)');R(-26,-14,40,28,'#b8783a');R(-22,-14,8,28,c);R(-6,-14,6,28,'#8a5424');R(14,-10,10,20,'#a06a30');R(24,-4,10,8,'#555');R(-34,-4,8,8,'#6a4020');ctx.restore();return;}
  if(p.st==='hand')return;
  const wob=clamp(1-p.spin/60,0,1),ox=Math.cos(t*14+p.ix)*wob*7,oy=Math.sin(t*14+p.ix)*wob*4,X=x+ox,Y=y+oy;
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x+4,y+16,PR+2,10,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#7a4a20';ctx.beginPath();ctx.ellipse(X,Y+6,PR,PR*.7,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#c8884a';ctx.beginPath();ctx.ellipse(X,Y,PR,PR*.7,0,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.beginPath();ctx.ellipse(X,Y,PR-3,PR*.7-3,0,0,Math.PI*2);ctx.clip();
  for(let i=0;i<4;i++){const a=p.ang+i*Math.PI/2;ctx.strokeStyle=i%2?c:'#fff';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X+Math.cos(a)*PR,Y+Math.sin(a)*PR*.7);ctx.stroke();}
  ctx.restore();ctx.strokeStyle=c;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(X,Y,PR-2,PR*.7-2,0,0,Math.PI*2);ctx.stroke();
  R(X-5,Y-8,10,10,'#5a3418');R(X-3,Y-12,6,6,'#7a4a20');
  if(p.spin>55){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(X,Y,PR+6,PR*.7+5,0,p.ang,p.ang+2);ctx.stroke();}}
function chipPos(g,i){const n=g.ps.length,w=270;return{x:CW/2+(i-(n-1)/2)*(w+14),y:44,w};}
function render(g,dt,names){
  const top_=6,k=Math.min(SW/CW,(SH-top_-6)/CH),ox=(SW-CW*k)/2,oy=top_+(SH-top_-6-CH*k)/2,nm=names||{},C=window.Crab,t=g.t;
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,10));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1a1410';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  R(0,0,CW,CH,'#c89868');for(let i=0;i<500;i++)R((i*733)%CW,(i*397)%CH,(i%3)+2,3,i%2?'#b4845a':'#d8ac7c');
  R(0,0,CW,90,'#5aa03a');R(0,CH-40,CW,40,'#5aa03a');
  if(window.SPR){[[80,160],[80,620],[1520,200],[1520,700],[260,840],[1340,850]].forEach(([x,y],i)=>SPR.draw(ctx,'town',[3,15,4,16,29,17][i],x,y,4));}
  // a roda riscada
  ctx.fillStyle='#bf8e5e';ctx.beginPath();ctx.arc(CX,CY,RR,0,Math.PI*2);ctx.fill();
  for(let a=0;a<64;a++)if(a%2===0){const an=a/64*Math.PI*2;ctx.save();ctx.translate(CX+Math.cos(an)*RR,CY+Math.sin(an)*RR);ctx.rotate(an+Math.PI/2);R(-14,-3,28,6,'rgba(255,255,255,.85)');ctx.restore();}
  R(CX-4,CY-4,8,8,'rgba(255,255,255,.5)');
  // meninos em volta, segurando o pião antes de lançar
  g.ps.forEach(p=>{const a=HA[p.ix],x=CX+Math.cos(a)*(RR+110),y=CY+Math.sin(a)*(RR+110);
    ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(x,y+24,22,7,0,0,Math.PI*2);ctx.fill();
    if(C&&C.SP&&C.SP.ppl){const P=C.SP.ppl[(p.ix*3+1)%C.SP.ppl.length];C.spr(P[0],P[1],x,y,3.4,Math.cos(a)>0);}
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 15px Inter';const tw=ctx.measureText(p._nm).width+12;R(x-tw/2,y-60,tw,20,'rgba(0,0,0,.6)');ctx.fillStyle=p.col;ctx.fillText(p._nm,x,y-50);
    if(p.st==='hand'&&g.cd<=0){const hx=x-Math.cos(a)*30,hy=y-Math.sin(a)*30;R(hx-14,hy-16,28,30,'#c8884a');R(hx-14,hy-6,28,7,p.col);R(hx-3,hy+14,6,8,'#555');
      for(let i=0;i<6;i++)R(hx+Math.cos(p.aim)*(30+i*26)-3,hy+Math.sin(p.aim)*(30+i*26)-3,6,6,'rgba(255,255,255,'+(.9-i*.13)+')');}
    if(p.cord>0){ctx.strokeStyle='#f0e0b0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y-10);ctx.quadraticCurveTo((x+p.x)/2+Math.sin(t*40)*20,(y+p.y)/2,p.x,p.y);ctx.stroke();}});
  // piões
  g.ps.slice().sort((a,c)=>(a.st==='down'?-1:0)-(c.st==='down'?-1:0)||a.y-c.y).forEach(p=>top(R,p,t));
  // barrinha de giro
  g.ps.forEach(p=>{if(p.st!=='spin')return;const w=50;R(p.x-w/2,p.y+PR+4,w,7,'rgba(0,0,0,.5)');R(p.x-w/2+1,p.y+PR+5,(w-2)*clamp(p.spin/100,0,1),5,p.spin>35?p.col:'#FF5A5A');});
  g.fx.forEach(f=>{ctx.globalAlpha=clamp(f.t/.35,0,1);R(f.x-3,f.y-3,6,6,f.c);ctx.globalAlpha=1;});
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='42px Bungee, Inter';ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.65)';const y=f.y-(1.4-f.t)*30;ctx.strokeText(f.txt,f.x,y);ctx.fillStyle=f.col;ctx.fillText(f.txt,f.x,y);ctx.globalAlpha=1;});
  // placar
  g.ps.forEach((q,i)=>{const c=chipPos(g,i);R(c.x-c.w/2,c.y-28,c.w,56,'rgba(0,0,0,.65)');ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='800 20px Inter';ctx.fillStyle=q.col;ctx.fillText(q._nm,c.x-c.w/2+12,c.y);
    for(let r=0;r<WIN;r++){ctx.fillStyle=r<q.pts?q.col:'rgba(255,255,255,.2)';ctx.beginPath();ctx.arc(c.x+c.w/2-20-r*22,c.y,8,0,Math.PI*2);ctx.fill();}});
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(g.ph==='launch'&&g.cd<=0){const left=Math.max(0,Math.ceil(LT-g.phT));ctx.font='22px Bungee, Inter';const m='SEGURA GIRAR E SOLTA PRA LANÇAR · '+left+'s';ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(m,CX+2,CY+2);ctx.fillStyle='#fff';ctx.fillText(m,CX,CY);}
  if(g.cd>0){ctx.font='110px Bungee, Inter';ctx.lineWidth=12;ctx.strokeStyle='rgba(0,0,0,.6)';const n=String(Math.ceil(g.cd));ctx.strokeText(n,CX,CY);ctx.fillStyle='#FFD43B';ctx.fillText(n,CX,CY);
    ctx.font='30px Bungee, Inter';ctx.fillStyle='#fff';const m='RODADA '+g.round;ctx.strokeText(m,CX,CY+90);ctx.fillText(m,CX,CY+90);}
  if(g.ph==='rend'&&g.win>=0){const w=g.ps[g.win];R(0,CY-60,CW,120,'rgba(0,0,0,.55)');ctx.font='54px Bungee, Inter';ctx.fillStyle=w.col;ctx.fillText('RODADA DE '+w._nm.toUpperCase()+'!',CX,CY);}
  if(g.ph==='end'){R(0,0,CW,CH,'rgba(0,0,0,.55)');const w=rank(g)[0];ctx.font='60px Bungee, Inter';ctx.fillStyle=w.col;ctx.fillText(w._nm.toUpperCase()+' É O REI DO PIÃO!',CX,CH/2-20);ctx.font='32px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(w.pts+' rodadas',CX,CH/2+46);}
}
function rank(g){return g.ps.slice().sort((a,c)=>c.pts-a.pts||a.ix-c.ix).map(p=>Object.assign(p,{score:p.pts}));}
function cx(g){const pl={};g.ps.forEach(p=>{if(p.bot)return;let l;if(p.st==='hand')l='🌀 mira no joystick, segura GIRAR e solta';else if(p.st==='spin')l='🌀 joystick inclina · TRANCO dá investida';else l='😵 seu pião caiu, espera a próxima';pl[p.id]={l,c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ps.map(p=>(p._nm||p.name)+' '+p.pts).join(' · ')};}
window.Piao={create,step,render,rank,cx,BTNS:[{l:'GIRAR',c:'#FF8A3D',t:'charge',ms:1000},{l:'TRANCO',c:'#FF5A5A'}]};
})();
