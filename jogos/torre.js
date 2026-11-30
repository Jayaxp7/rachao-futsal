// ===== Torre 2D (prédio com guindaste) =====
// Jogo de TV: tela dividida, cada um constrói o seu prédio. O guindaste balança o andar; aperte SOLTAR na hora certa.
// O que sobra pra fora é cortado e cai. Errou de vez: perde uma vida (3). Ganha o prédio mais alto em 2 minutos.
// Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, sWhistle, AC. Tudo em pixel art.
'use strict';
(function(){
const CW=1600,CH=900,BH=34,BASE=150,TIME=120,GY=820,LIVES=3;
const COLS=['#FF5A5A','#4DA3FF','#FFD43B','#7CFF6B'];
const shade=(h,f)=>{const n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,m=v=>Math.max(0,Math.min(255,Math.round(v*f)));return'rgb('+m(r)+','+m(g)+','+m(b)+')';};

function create(players){const N=Math.max(1,Math.min(4,players.length)),W=CW/N;
  const g={t:0,cd:3.2,ph:'play',N,W,fl:[],said:{},clouds:[],
    ps:players.slice(0,4).map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,ix:i,col:COLS[i%4],lp:null,
      bl:[{x:W/2,w:BASE,win:0}],h:0,lives:LIVES,out:false,perf:0,best:0,cam:0,ch:[],ph:Math.random()*6,cur:{st:'swing',x:W/2,y:0,vy:0,w:BASE},ai:{tol:12,wait:0},shake:0,outT:0}))};
  for(let i=0;i<12;i++)g.clouds.push({x:Math.random()*CW,y:60+Math.random()*500,s:2+Math.floor(Math.random()*3),v:8+Math.random()*14});
  return g;}
const top=p=>p.bl[p.bl.length-1];
const amp=p=>Math.min(p.bl[0].w*1.1,70+p.h*5);
function spd(p){return 1.9+Math.min(1.6,p.h*.045);}
function release(g,p){if(p.cur.st!=='swing')return;p.cur.st='fall';p.cur.vy=0;snd('rel');}
function land(g,p){const c=p.cur,t=top(p),Y=stackTopY(p)-BH,dx=c.x-t.x,ov=Math.min(c.x+c.w/2,t.x+t.w/2)-Math.max(c.x-c.w/2,t.x-t.w/2);
  if(ov<=4){p.ch.push({x:c.x,y:Y,w:c.w,vy:120,vx:dx>0?120:-120,r:0});p.lives--;p.perf=0;p.shake=10;snd('miss');float(g,p,'ERROU!','#FF8A8A');
    if(p.lives<=0){p.out=true;p.outT=g.t;float(g,p,'FIM DA OBRA!','#FFD43B');}}
  else if(Math.abs(dx)<=6){p.perf++;const w=Math.min(BASE,c.w+(p.perf>=3?10:0));p.bl.push({x:t.x,w,win:Math.random()*1e6|0});p.h++;p.shake=4;snd('perf');
    float(g,p,p.perf>=3?'PERFEITO x'+p.perf+'!':'PERFEITO!','#7CFF6B');}
  else{p.perf=0;const nx=(Math.max(c.x-c.w/2,t.x-t.w/2)+Math.min(c.x+c.w/2,t.x+t.w/2))/2;p.bl.push({x:nx,w:ov,win:Math.random()*1e6|0});p.h++;p.shake=6;snd('land');
    const cw=c.w-ov,cx=dx>0?nx+ov/2+cw/2:nx-ov/2-cw/2;p.ch.push({x:cx,y:Y,w:cw,vy:60,vx:dx>0?90:-90,r:0});}
  p.best=Math.max(p.best,p.h);
  if(!p.out){p.cur={st:'swing',x:g.W/2,y:0,vy:0,w:top(p).w};p.ph=Math.random()<.5?0:Math.PI;p.ai.tol=3+Math.random()*(p.h<8?20:30);p.ai.wait=.4+Math.random()*.6;}}
function float(g,p,txt,col){g.fl.push({p:p.ix,txt,col,t:1.2});}
function step(g,dt,inputs){g.t+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);g.clouds.forEach(c=>{c.x+=c.v*dt;if(c.x>CW+100)c.x=-100;});
  if(g.ph==='end')return;
  if(g.cd>0){g.cd-=dt;g.ps.forEach(p=>{if(!p.bot){const c=inputs[p.id],b=c&&Array.isArray(c.b)&&Array.isArray(c.b[0])?c.b[0][0]|0:0;p.lp=b;}});
    if(g.cd<=0&&typeof narrate==='function')narrate('Construam!');return;}
  const tt=g.t-3.2;
  g.ps.forEach(p=>{p.shake=Math.max(0,p.shake-dt*30);
    p.ch.forEach(k=>{k.vy+=900*dt;k.y+=k.vy*dt;k.x+=k.vx*dt;k.r+=dt*(k.vx>0?3:-3);});p.ch=p.ch.filter(k=>k.y+p.cam<CH+150);
    const tgt=Math.max(0,p.h*BH-330);p.cam+=(tgt-p.cam)*Math.min(1,dt*3);
    if(p.out)return;const c=p.cur;
    // botão SOLTAR
    if(!p.bot){const ci=inputs[p.id],n=ci&&Array.isArray(ci.b)&&Array.isArray(ci.b[0])?ci.b[0][0]|0:0;if(p.lp==null)p.lp=n;if(n>p.lp){p.lp=n;release(g,p);}}
    if(c.st==='swing'){p.ph+=dt*spd(p);c.x=g.W/2+Math.sin(p.ph)*amp(p);
      if(p.bot){p.ai.wait-=dt;if(p.ai.wait<=0&&Math.abs(c.x-top(p).x)<p.ai.tol&&Math.cos(p.ph)!==0)release(g,p);}}
    else{c.vy+=1400*dt;c.y+=c.vy*dt;if(c.y>=stackTopY(p)-BH/2-hookY(p))land(g,p);}});
  const alive=g.ps.filter(p=>!p.out);
  if(tt>=TIME||!alive.length){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);const w=rank(g)[0];if(w&&typeof narrate==='function')narrate((w._nm||w.name)+' fez o prédio mais alto!');}
  else if(!g.said.h20&&g.ps.some(p=>p.h>=20)){g.said.h20=1;if(typeof narrate==='function')narrate('Vinte andares!');}}
// alturas em coordenadas de tela (sem câmera): topo da pilha e altura do gancho
const stackTopY=p=>GY-BH*(p.bl.length);       // y do topo da pilha (o 1º bloco é a base)
const hookY=p=>stackTopY(p)-BH*5;             // o andar balança 5 andares acima
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='rel'){noise(t,.08,'bandpass',1800,2,.04,.01);}
  else if(k==='land'){tone(t,.15,'sine',160,60,.25);noise(t,.1,'lowpass',700,.7,.15,.002);}
  else if(k==='perf'){tone(t,.12,'sine',160,60,.2);[784,1046,1318].forEach((f,i)=>tone(t+.05+i*.06,.1,'triangle',f,0,.07));}
  else if(k==='miss'){tone(t,.4,'sawtooth',300,80,.08);}}

// ---------- desenho ----------
function render(g,dt,names){
  const topM=6,k=Math.min(SW/CW,(SH-topM-6)/CH),ox=(SW-CW*k)/2,oy=topM+(SH-topM-6-CH*k)/2,nm=names||{},t=g.t,W=g.W;
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,12));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#0d1a2a';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  g.ps.forEach((p,i)=>{const X=i*W,cam=p.cam,sh=p.shake?(Math.random()-.5)*p.shake:0;
    ctx.save();ctx.beginPath();ctx.rect(X,0,W,CH);ctx.clip();ctx.translate(X+sh,0);
    // céu em faixas (fica mais escuro quanto mais alto)
    const dk=clamp(cam/2500,0,1);const sky=['#7fc8ff','#8fd0ff','#a2d8ff','#b6e0ff'];
    for(let y=0;y<CH;y+=60){const f=y/CH;R(0,y,W,60,mix(sky[Math.min(3,Math.floor(f*4))],'#1b2550',dk*(1-f*.5)));}
    if(dk>.4)for(let s=0;s<30;s++){const sx=(s*137+i*53)%W,sy=(s*311)%(CH-200);R(sx,sy,3,3,'rgba(255,255,255,'+(dk-.4)+')');}
    g.clouds.forEach(c=>{const cx=(c.x-X+CW)%CW-60,cy=c.y+cam*.3;if(cy>CH+40)return;const s=c.s*6;R(cx,cy,s*6,s,'#fff');R(cx+s,cy-s,s*3,s,'#fff');R(cx+s*2,cy-s*2,s*2,s,'#fff');});
    // chão (desce com a câmera)
    const gy=GY+cam;if(gy<CH+40){R(0,gy,W,CH,'#7a4a24');R(0,gy,W,12,'#5aa03a');R(0,gy+12,W,6,'#3f7a2a');
      for(let x=8;x<W;x+=40)R(x,gy+28+((x*7)%20),10,6,'#6a3e1c');
      if(window.SPR){SPR.draw(ctx,'town',3,40,gy-26,3);SPR.draw(ctx,'town',4,W-40,gy-26,3);}}
    // blocos da pilha
    p.bl.forEach((b,j)=>{const y=GY-BH*(j+1)+cam;if(y>CH+BH||y<-BH)return;if(j===0){R(b.x-b.w/2-10,y,b.w+20,BH,'#8a8f98');R(b.x-b.w/2-10,y,b.w+20,5,'#b8bec8');R(b.x-b.w/2-10,y+BH-5,b.w+20,5,'#5d626b');return;}floor(R,b.x,y,b.w,p.col,b.win,false);});
    // pedaços caindo
    p.ch.forEach(c=>{ctx.save();ctx.translate(Math.round(c.x),Math.round(c.y+cam+BH/2));ctx.rotate(c.r);floor(R,0,-BH/2,c.w,p.col,7,true);ctx.restore();});
    // guindaste + andar balançando
    if(!p.out){const c=p.cur,hy=hookY(p)+cam,by=c.st==='swing'?hy:hy+c.y,beamY=Math.max(18,hy-170);
      R(0,beamY,W,14,'#e0a020');for(let x=0;x<W;x+=28)R(x+4,beamY+3,14,8,'#b07810');R(W/2-14,beamY-10,28,10,'#555');
      if(c.st==='swing'){ctx.strokeStyle='#333';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W/2,beamY+14);ctx.lineTo(c.x,by-BH/2-12);ctx.stroke();R(c.x-6,by-BH/2-14,12,8,'#333');}
      floor(R,c.x,by-BH/2,c.w,p.col,(p.bl.length*7919)|0,false);}
    // nome e altura
    R(0,CH-52,W,52,'rgba(0,0,0,.6)');R(0,CH-52,W,5,p.col);ctx.textBaseline='middle';ctx.textAlign='left';ctx.font='800 20px Inter';ctx.fillStyle=p.col;ctx.fillText(p._nm,14,CH-24);
    ctx.textAlign='right';ctx.font='20px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(p.h+' ANDARES',W-14,CH-24);
    for(let l=0;l<LIVES;l++)heart(R,W/2-36+l*26,CH-34,l<p.lives);
    if(p.out){R(0,CH/2-50,W,100,'rgba(0,0,0,.55)');ctx.textAlign='center';ctx.font='30px Bungee, Inter';ctx.fillStyle='#FFD43B';ctx.fillText('OBRA ENCERRADA',W/2,CH/2-12);ctx.font='800 18px Inter';ctx.fillStyle='#fff';ctx.fillText(p.h+' andares',W/2,CH/2+22);}
    g.fl.filter(f=>f.p===i).forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);ctx.textAlign='center';ctx.font='30px Bungee, Inter';ctx.lineWidth=7;ctx.strokeStyle='rgba(0,0,0,.6)';
      const y=hookY(p)+cam+80-(1.2-f.t)*50;ctx.strokeText(f.txt,W/2,y);ctx.fillStyle=f.col;ctx.fillText(f.txt,W/2,y);ctx.globalAlpha=1;});
    ctx.restore();if(i)R(X-2,0,4,CH,'#0d1a2a');});
  // tempo
  ctx.textAlign='center';ctx.textBaseline='middle';
  const left=Math.max(0,Math.ceil(TIME-Math.max(0,g.t-3.2)));R(CW/2-70,6,140,40,'rgba(0,0,0,.6)');ctx.font='24px Bungee, Inter';ctx.fillStyle=left<=10?'#FF5A5A':'#fff';
  ctx.fillText(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),CW/2,27);
  if(g.cd>0){const n=Math.ceil(g.cd);ctx.font='120px Bungee, Inter';ctx.lineWidth=12;ctx.strokeStyle='rgba(0,0,0,.6)';const tx=n>3?'':String(n);ctx.strokeText(tx,CW/2,CH/2);ctx.fillStyle='#FFD43B';ctx.fillText(tx,CW/2,CH/2);
    ctx.font='30px Bungee, Inter';ctx.fillStyle='#fff';const m='APERTE SOLTAR QUANDO O ANDAR ESTIVER EM CIMA DO PRÉDIO!';ctx.strokeText(m,CW/2,CH/2+100);ctx.fillText(m,CW/2,CH/2+100);}
  else if(g.t-3.2<1){ctx.globalAlpha=Math.max(0,1-(g.t-3.2));ctx.font='110px Bungee, Inter';ctx.fillStyle='#7CFF6B';ctx.fillText('CONSTRÓI!',CW/2,CH/2);ctx.globalAlpha=1;}
}
// um andar em pixel art: parede na cor do jogador, janelas acesas, laje
function floor(R,cx,y,w,col,seed,chunk){const x=cx-w/2;R(x,y,w,BH,shade(col,.55));R(x+2,y+2,w-4,BH-6,col);R(x+2,y+2,w-4,4,shade(col,1.25));R(x,y+BH-4,w,4,shade(col,.4));
  let s=seed||1;for(let wx=x+8;wx+14<=x+w-6;wx+=22){s=(s*9301+49297)%233280;const lit=s%3!==0;R(wx,y+10,14,14,'#2a2a3a');R(wx+2,y+12,10,10,lit?'#ffe38a':'#5a7090');if(lit)R(wx+2,y+12,4,4,'#fff6c8');}}
function heart(R,x,y,on){const c=on?'#FF4B5C':'rgba(0,0,0,.35)',P=3;[[1,0,2],[4,0,2],[0,1,7],[0,2,7],[1,3,5],[2,4,3],[3,5,1]].forEach(([a,b,w])=>R(x+a*P,y+b*P,w*P,P,c));}
function mix(a,b,f){const p=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255];},A=p(a),B=p(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*f)).join(',')+')';}
function rank(g){return g.ps.slice().sort((a,b)=>b.h-a.h||b.lives-a.lives).map(p=>Object.assign(p,{score:p.h}));}
function cx(g){const pl={},R=rank(g),left=Math.max(0,Math.ceil(TIME-Math.max(0,g.t-3.2)));
  g.ps.forEach(p=>{if(!p.bot)pl[p.id]={l:'🏗️ '+p.h+' andares · '+'❤'.repeat(Math.max(0,p.lives))+(p.out?' · acabou':''),c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,nj:1,sc:g.ph==='end'?'Fim! '+(R[0]?(R[0]._nm||R[0].name)+' venceu':''):g.cd>0?'Prepara…':(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))};}
window.Torre={create,step,render,rank,cx,BTNS:[{l:'SOLTAR',c:'#FF8A3D'}],TIME};
})();
