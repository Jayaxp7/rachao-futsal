// ===== Pique-bandeira =====
// Dois times (até 8). Roube a bandeira do outro lado e traga pro seu campo. No campo inimigo você pode ser pego:
// pego = COLADO no lugar até um companheiro livre vir te encostar. Quem leva a bandeira e é pego solta ela (volta pra base).
// Primeiro a 3 bandeiras (ou mais no fim dos 4 min). Controle: joystick move, CORRER dá um arranco.
'use strict';
(function(){
const CW=1600,CH=900,X0=90,X1=1510,Y0=140,Y1=840,MX=800,FY=490,WIN=3,TIME=240,TAG=44,SP=245,CARRY=222,DASH=470;
const TC=['#FFD43B','#4DA3FF'],TN=['AMARELO','AZUL'],FX=[190,1410];
const d2=(a,b,c,d)=>Math.hypot(a-c,b-d);
const side=x=>x<MX?0:1;
function create(players){const g={t:0,cd:3,ph:'play',sc:[0,0],fl:[],fx:[],rs:0,
  ps:players.slice(0,8).map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,ix:i,team:i%2,col:TC[i%2],x:0,y:0,frozen:false,imm:0,flag:false,dash:0,dcd:0,face:1,lp:null,ai:{t:0,tx:0,ty:0,role:0}}))};
  place(g);return g;}
function place(g){[0,1].forEach(t=>{const m=g.ps.filter(p=>p.team===t);m.forEach((p,k)=>{p.frozen=false;p.imm=0;p.flag=false;p.dash=0;p.dcd=0;
    p.x=t?1200+(k%2)*80:400-(k%2)*80;p.y=Y0+(k+1)*(Y1-Y0)/(m.length+1);p.face=t?-1:1;p.ai.role=k%3===0?0:k%3===1?1:2;p.ai.t=0;});});}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.5});}
function say(t){if(typeof narrate==='function')narrate(t);}
function A_def(p){return p.ai.role===0;}
function carrier(g,t){return g.ps.find(p=>p.team===t&&p.flag);} // t = time que carrega
function step(g,dt,inputs){g.t+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);g.fx=g.fx.filter(f=>(f.t-=dt)>0);g.fx.forEach(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=380*dt;});
  if(g.ph==='end')return;
  const IN=p=>{const c=!p.bot&&inputs&&inputs[p.id];const j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)?c.b:[],a=Array.isArray(b[0])?b[0]:[0,0];
    const o={jx:clamp((+j[0]||0)/100,-1,1),jy:clamp((+j[1]||0)/100,-1,1),press:false};if(p.lp==null)p.lp=a[0]|0;if((a[0]|0)>p.lp){p.lp=a[0]|0;o.press=true;}return o;};
  const ins=g.ps.map(p=>p.bot?null:IN(p));
  if(g.cd>0){g.cd-=dt;if(g.cd<=0)say('Valendo!');return;}
  if(g.rs>0){g.rs-=dt;if(g.rs<=0){place(g);g.cd=1.6;}return;}
  g.ps.forEach(p=>{p.imm=Math.max(0,p.imm-dt);p.dash=Math.max(0,p.dash-dt);p.dcd=Math.max(0,p.dcd-dt);
    if(p.frozen)return;
    let vx=0,vy=0;
    if(!p.bot){const i=ins[p.ix];vx=i.jx;vy=i.jy;if(i.press&&p.dcd<=0){p.dash=.22;p.dcd=2.6;snd('dash');}}
    else{const A=p.ai;A.t-=dt;const foe=1-p.team,home=p.team===0,myF=FX[p.team],enF=FX[foe];
      const inEn=side(p.x)===foe,mates=g.ps.filter(q=>q.team===p.team);
      const frozenMate=mates.filter(q=>q.frozen).sort((a,c)=>d2(p.x,p.y,a.x,a.y)-d2(p.x,p.y,c.x,c.y))[0];
      const intr=g.ps.filter(q=>q.team===foe&&!q.frozen&&side(q.x)===p.team).sort((a,c)=>d2(a.x,a.y,myF,FY)-d2(c.x,c.y,myF,FY))[0];
      let tx,ty;
      if(p.flag){tx=home?MX-120:MX+120;ty=p.y+(Math.random()-.5)*10;const th=g.ps.find(q=>q.team===foe&&!q.frozen&&d2(q.x,q.y,p.x,p.y)<170);if(th){ty=p.y+(p.y>th.y?1:-1)*120;}
}
      else if(A.role===0&&intr&&d2(intr.x,intr.y,myF,FY)<430){tx=intr.x;ty=intr.y;} // zagueiro: caça invasor
      else if(frozenMate&&(A.role!==0||mates.every(q=>q===p||q.ai.role===0||q.frozen))&&!(d2(frozenMate.x,frozenMate.y,p.x,p.y)>900)){tx=frozenMate.x;ty=frozenMate.y;} // resgate
      else if(A.role===0){tx=myF+(home?150:-150);ty=FY+Math.sin(g.t*.9+p.ix)*150;}
      else{tx=enF;ty=FY;if(!inEn){tx=MX+(foe?160:-160);ty=Y0+60+((p.ix*97)%(Y1-Y0-120));}
        A.th=g.ps.filter(q=>q.team===foe&&!q.frozen&&side(q.x)===foe&&d2(q.x,q.y,p.x,p.y)<190).sort((a_,c)=>d2(a_.x,a_.y,p.x,p.y)-d2(c.x,c.y,p.x,p.y))[0]||null;}
      vx=tx-p.x;vy=ty-p.y;const m=Math.hypot(vx,vy);if(m>8){vx/=m;vy/=m;}else vx=vy=0;
      const th=(!p.flag&&A.role!==0&&!frozenMate)?A.th:null;
      if(th&&inEn){const dd=d2(th.x,th.y,p.x,p.y),ax=(p.x-th.x)/dd,ay=(p.y-th.y)/dd,lat=(ax*vy-ay*vx)>=0?1:-1;vx=vx*.6+(-ay*lat)*1.0+ax*.5;vy=vy*.6+(ax*lat)*1.0+ay*.5;
        if(p.dcd<=0&&dd<95){p.dash=.22;p.dcd=2.6;}}
      if(p.flag){const th2=g.ps.find(q=>q.team===foe&&!q.frozen&&d2(q.x,q.y,p.x,p.y)<150);if(th2){const dd=d2(th2.x,th2.y,p.x,p.y);vy+=(p.y>th2.y?1:-1)*.9;void dd;if(p.dcd<=0&&dd<100){p.dash=.22;p.dcd=2.6;}}}
      if(A.role===0&&!p.flag)p.ai.t=0;}
    const m=Math.hypot(vx,vy);if(m>1){vx/=m;vy/=m;}
    const sp=(p.dash>0?DASH:(p.flag?CARRY:SP)*(p.bot?(A_def(p)?.86:.9):1));
    if(p.dash>0&&m<.1){vx=p.face;}
    p.x=clamp(p.x+vx*sp*dt,X0+16,X1-16);p.y=clamp(p.y+vy*sp*dt,Y0+16,Y1-16);if(Math.abs(vx)>.1)p.face=vx>0?1:-1;p.mv=m>.1||p.dash>0;});
  // pegar bandeira inimiga
  g.ps.forEach(p=>{if(p.frozen||p.flag)return;const foe=1-p.team;if(carrier(g,p.team)||g.ps.some(q=>q.flag&&q.team===p.team))return;
    if(d2(p.x,p.y,FX[foe],FY)<40){p.flag=true;float(g,p.x,p.y-80,'PEGOU A BANDEIRA!',TC[p.team]);snd('flag');say('Bandeira roubada!');}});
  // pegar (colar) invasores
  g.ps.forEach(p=>{if(p.frozen)return;g.ps.forEach(e=>{if(e.team===p.team||e.frozen||e.imm>0)return;if(side(e.x)!==p.team||side(p.x)!==p.team)return;
    if(d2(p.x,p.y,e.x,e.y)<TAG){e.frozen=true;e.dash=0;const had=e.flag;e.flag=false;float(g,e.x,e.y-70,'COLADO!','#8FE3FF');snd('tag');
      for(let i=0;i<10;i++)g.fx.push({x:e.x,y:e.y-10,vx:(Math.random()-.5)*260,vy:-Math.random()*220,t:.7,c:'#bff4ff'});
      if(had){float(g,FX[1-e.team],FY-100,'BANDEIRA VOLTOU','#fff');say('Bandeira de volta!');}
      say(Math.random()<.5?'Colou!':'Pego!');}});});
  // descolar: companheiro livre encosta
  g.ps.forEach(f=>{if(!f.frozen)return;const h=g.ps.find(q=>q.team===f.team&&!q.frozen&&q!==f&&d2(q.x,q.y,f.x,f.y)<TAG+6);
    if(h){f.frozen=false;f.imm=1.6;float(g,f.x,f.y-70,'LIVRE!','#7CFF6B');snd('free');say('Salvou!');}});
  // capturou
  g.ps.forEach(p=>{if(!p.flag)return;if(side(p.x)===p.team&&Math.abs(p.x-MX)>30){g.sc[p.team]++;p.flag=false;float(g,MX,FY-60,'PONTO '+TN[p.team]+'!',TC[p.team]);snd('score');say('Ponto do time '+TN[p.team].toLowerCase());
      if(g.sc[p.team]>=WIN)end(g);else g.rs=2.2;}});
  if(g.ph==='play'&&g.t-3>=TIME)end(g);
}
function end(g){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);say(g.sc[0]===g.sc[1]?'Empate!':'Time '+TN[g.sc[0]>g.sc[1]?0:1].toLowerCase()+' venceu!');}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='dash')noise(t,.14,'bandpass',1500,1.3,.06,.02);
  else if(k==='tag'){tone(t,.12,'square',700,200,.1);noise(t,.1,'highpass',3000,.8,.08,.001);}
  else if(k==='free')[523,659,784].forEach((f,i)=>tone(t+i*.07,.1,'triangle',f,0,.08));
  else if(k==='flag')[392,523].forEach((f,i)=>tone(t+i*.08,.1,'square',f,0,.06));
  else if(k==='score')[523,659,784,1047].forEach((f,i)=>tone(t+i*.09,.14,'triangle',f,0,.1));}

function render(g,dt,names){
  const top=6,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,nm=names||{},C=window.Crab;
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,10));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1a1410';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  R(0,0,CW,CH,'#4a8a30');for(let x=X0;x<X1;x+=100)R(x,Y0,50,Y1-Y0,'rgba(255,255,255,.04)');
  for(let i=0;i<260;i++)R((i*733)%CW,(i*397)%CH,4,4,i%2?'#3f7a2a':'#5a9a3c');
  if(window.SPR)[[40,200],[40,520],[1560,260],[1560,640],[120,880],[1480,880]].forEach(([x,y],i)=>SPR.draw(ctx,'town',[3,4,15,16,29,17][i],x,y,4));
  // campo: cada metade com um tom
  R(X0,Y0,MX-X0,Y1-Y0,'rgba(255,212,59,.10)');R(MX,Y0,X1-MX,Y1-Y0,'rgba(77,163,255,.12)');
  ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=6;ctx.strokeRect(X0,Y0,X1-X0,Y1-Y0);R(MX-3,Y0,6,Y1-Y0,'#fff');
  ctx.beginPath();ctx.arc(MX,(Y0+Y1)/2,60,0,Math.PI*2);ctx.stroke();
  [0,1].forEach(t=>{ctx.fillStyle=TC[t];ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(FX[t],FY,52,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=TC[t];ctx.lineWidth=4;ctx.beginPath();ctx.arc(FX[t],FY,52,0,Math.PI*2);ctx.stroke();});
  // bandeiras (na base se ninguém levando)
  const flag=(x,y,c,w)=>{R(x-3,y-70,6,76,'#d8d0c0');R(x-3,y+4,14,4,'#8a7a60');ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+3,y-70);ctx.lineTo(x+3+46+w,y-58);ctx.lineTo(x+3,y-40);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=2;ctx.stroke();};
  [0,1].forEach(t=>{if(!g.ps.some(p=>p.flag&&p.team!==t))flag(FX[t],FY,TC[t],Math.sin(g.t*5+t)*5);});
  g.ps.slice().sort((a,c)=>a.y-c.y).forEach(p=>{const x=p.x,y=p.y;
    R(x-16,y+20,32,8,'rgba(0,0,0,.28)');ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y+24),20,7,0,0,Math.PI*2);ctx.fill();
    if(p.dash>0){ctx.globalAlpha=.3;if(C&&C.SP&&C.SP.ppl){const P=C.SP.ppl[p.ix%C.SP.ppl.length];C.spr(P[0],P[1],x-p.face*26,y,3.4,p.face<0);}ctx.globalAlpha=1;}
    if(C&&C.SP&&C.SP.ppl){const P=C.SP.ppl[p.ix%C.SP.ppl.length],bob=p.mv&&!p.frozen&&Math.sin(g.t*14+p.ix)>0?-3:0;C.spr(P[0],P[1],x,y+bob,3.4,p.face<0);}
    if(p.frozen){ctx.fillStyle='rgba(140,225,255,.55)';ctx.fillRect(x-24,y-34,48,64);ctx.strokeStyle='#d8f8ff';ctx.lineWidth=3;ctx.strokeRect(x-24,y-34,48,64);R(x-14,y-26,6,10,'rgba(255,255,255,.7)');}
    if(p.imm>0&&Math.sin(g.t*30)>0){ctx.strokeStyle='#7CFF6B';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y-4,32,0,Math.PI*2);ctx.stroke();}
    if(p.flag){const fl=FX[1-p.team];void fl;R(x+8,y-72,4,50,'#d8d0c0');ctx.fillStyle=TC[1-p.team];ctx.beginPath();ctx.moveTo(x+12,y-72);ctx.lineTo(x+54,y-60);ctx.lineTo(x+12,y-44);ctx.closePath();ctx.fill();}
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 15px Inter';const tw=ctx.measureText(p._nm).width+12;R(x-tw/2,y-60,tw,20,'rgba(0,0,0,.6)');ctx.fillStyle=p.col;ctx.fillText((p.frozen?'❄ ':'')+p._nm,x,y-50);
    if(!p.bot&&p.dcd<=0&&!p.frozen){R(x-12,y+32,24,4,'#7CFF6B');}});
  g.fx.forEach(f=>{ctx.globalAlpha=clamp(f.t/.7,0,1);R(f.x-4,f.y-4,8,8,f.c);ctx.globalAlpha=1;});
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='38px Bungee, Inter';ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.65)';const y=f.y-(1.5-f.t)*30;ctx.strokeText(f.txt,f.x,y);ctx.fillStyle=f.col;ctx.fillText(f.txt,f.x,y);ctx.globalAlpha=1;});
  // placar
  ctx.textBaseline='middle';R(CW/2-300,8,600,50,'rgba(0,0,0,.7)');ctx.textAlign='center';ctx.font='26px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(g.sc[0]+' × '+g.sc[1],CW/2,33);
  [0,1].forEach(t=>{const d=t?1:-1,fr=g.ps.filter(p=>p.team===t&&p.frozen).length;ctx.fillStyle=TC[t];ctx.font='18px Bungee, Inter';ctx.textAlign=t?'left':'right';ctx.fillText(TN[t]+(fr?'  ❄'+fr:''),CW/2+d*70,33);});
  const left=Math.max(0,Math.ceil(TIME-Math.max(0,g.t-3)));ctx.textAlign='center';ctx.font='16px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' · 1º A '+WIN,CW/2,74);
  if(g.cd<=0&&g.rs<=0&&g.t<14){ctx.font='19px Bungee, Inter';const m='PEGUE A BANDEIRA ROXA DO OUTRO LADO · NO CAMPO INIMIGO VOCÊ PODE FICAR COLADO · COMPANHEIRO TE ENCOSTA PRA SOLTAR';const mm='ROUBE A BANDEIRA · COLADO NO CAMPO INIMIGO? UM COMPANHEIRO TE ENCOSTA PRA SOLTAR';void m;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(mm,CW/2+2,CH-30+2);ctx.fillStyle='#fff';ctx.fillText(mm,CW/2,CH-30);}
  if(g.cd>0){const n=Math.ceil(g.cd);ctx.font='120px Bungee, Inter';ctx.lineWidth=12;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(String(n),CW/2,CH/2);ctx.fillStyle='#FFD43B';ctx.fillText(String(n),CW/2,CH/2);}
  if(g.ph==='end'){R(0,0,CW,CH,'rgba(0,0,0,.55)');const w=g.sc[0]===g.sc[1]?-1:g.sc[0]>g.sc[1]?0:1;ctx.font='64px Bungee, Inter';ctx.fillStyle=w<0?'#fff':TC[w];ctx.fillText(w<0?'EMPATE!':'TIME '+TN[w]+' VENCEU!',CW/2,CH/2-20);
    ctx.font='34px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(g.sc[0]+' x '+g.sc[1]+' bandeiras',CW/2,CH/2+50);}
}
function rank(g){const mates=p=>g.ps.filter(q=>q.team===p.team&&q!==p).map(q=>q._nm||q.name).join(', ');
  return g.ps.slice().sort((a,c)=>g.sc[c.team]-g.sc[a.team]||a.ix-c.ix).map(p=>Object.assign(p,{score:g.sc[p.team],tn:TN[p.team],mate:mates(p)}));}
function cx(g){const pl={},left=Math.max(0,Math.ceil(TIME-Math.max(0,g.t-3)));
  g.ps.forEach(p=>{if(p.bot)return;let r;if(p.frozen)r='❄ COLADO! espera um companheiro te encostar';else if(p.flag)r='🚩 levando a bandeira! corre pro seu campo';else r='🏃 roube a bandeira · CORRER dá arranco';pl[p.id]={l:r,c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ph==='end'?'Fim! '+g.sc[0]+' x '+g.sc[1]:TN[0]+' '+g.sc[0]+' × '+g.sc[1]+' '+TN[1]+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')};}
window.Pique={create,step,render,rank,cx,BTNS:[{l:'CORRER',c:'#7CFF6B',cd:2.6}]};
})();
