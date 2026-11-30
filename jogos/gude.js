// ===== Bolinha de gude (triângulo) =====
// Jogo de TV por turnos, até 4. 15 bolinhas no triângulo riscado no chão. Na sua vez: mira no joystick, segura JOGAR e solta.
// Bolinha que sair do triângulo é sua e você joga de novo. Acertou a búlica de outro jogador: MATOU, toma 1 bolinha dele.
// Acabou o triângulo, ganha quem tiver mais. Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, AC.
'use strict';
(function(){
const CW=1600,CH=900,FX0=170,FX1=1430,FY0=130,FY1=790,LINE=730,RT=13,RS=17,TURN=20,TIME=420;
const PC=['#FFD43B','#4DA3FF','#FF5A5A','#7CFF6B'],GC=['#e84a5f','#2a9df4','#3ccf6e','#f5a623','#9b59b6','#1abc9c','#ff7eb6','#e0e0e0'];
const TRI={x:800,y:440,s:470},H=TRI.s*Math.sqrt(3)/2,TV=[[TRI.x,TRI.y-H*2/3],[TRI.x-TRI.s/2,TRI.y+H/3],[TRI.x+TRI.s/2,TRI.y+H/3]];
const d2=(a,b,c,d)=>Math.hypot(a-c,b-d);
function inTri(x,y){const s=(a,b)=>(x-b[0])*(a[1]-b[1])-(a[0]-b[0])*(y-b[1]);const d1=s(TV[0],TV[1]),d2_=s(TV[1],TV[2]),d3=s(TV[2],TV[0]);return !((d1<0||d2_<0||d3<0)&&(d1>0||d2_>0||d3>0));}
function homeX(g,i){const n=g.ps.length;return 800+(i-(n-1)/2)*200;}

function create(players){const g={t:0,cd:3,ph:'aim',phT:0,cur:0,ms:[],fl:[],fx:[],tk:0};
  g.ps=players.slice(0,4).map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,ix:i,col:PC[i],cnt:0,aim:-Math.PI/2,lp:null,lr:null,ai:{t:0},sh:null}));
  let n=0;for(let k=0;k<5;k++)for(let j=0;j<=k;j++){g.ms.push({x:TRI.x+(j-k/2)*44,y:TRV0()+100+k*40,vx:0,vy:0,r:RT,m:1,c:GC[(n*5)%GC.length],kind:'t',sw:Math.random()*6});n++;}
  g.ps.forEach((p,i)=>{p.sh={x:homeX(g,i),y:LINE,vx:0,vy:0,r:RS,m:1.6,c:p.col,kind:'s',own:i,sw:i};g.ms.push(p.sh);});
  turnStart(g);return g;}
function TRV0(){return TV[0][1];}
function turnStart(g){g.ph='aim';g.phT=0;const p=g.ps[g.cur];p.ai.t=1.4+Math.random()*1.2;
  if(p.bot){const t=pickTarget(g,p);p.aim=t.a;p.ai.pw=t.pw;}}
function pickTarget(g,p){const s=p.sh,ts=g.ms.filter(m=>m.kind==='t');let best=null,bs=-1e9;
  ts.forEach(m=>{const D=d2(s.x,s.y,m.x,m.y),a=Math.atan2(m.y-s.y,m.x-s.x);let cl=0;g.ms.forEach(o=>{if(o===m||o===s)return;const t=((o.x-s.x)*Math.cos(a)+(o.y-s.y)*Math.sin(a));if(t>0&&t<D){const pd=Math.abs(-(o.x-s.x)*Math.sin(a)+(o.y-s.y)*Math.cos(a));if(pd<o.r+s.r)cl++;}});
    const out={x:m.x+Math.cos(a)*120,y:m.y+Math.sin(a)*120},sc=-D*.01-cl*4+(inTri(out.x,out.y)?0:3)+Math.random();if(sc>bs){bs=sc;best={a,D};}});
  if(!best)return{a:-Math.PI/2,pw:.5};return{a:best.a+(Math.random()-.5)*.3,pw:clamp(.38+best.D/900+Math.random()*.2,.3,1)};}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.5});}
function say(t){if(typeof narrate==='function')narrate(t);}
function shoot(g,p,pw){const s=p.sh,sp=240+pw*1000;g.streak=(g.streak||0)+1;s.vx=Math.cos(p.aim)*sp;s.vy=Math.sin(p.aim)*sp;g.ph='roll';g.phT=0;g.kill={};g.flick=.25;snd('flick');}

function step(g,dt,inputs){g.t+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);g.fx=g.fx.filter(f=>(f.t+=dt)<1);g.flick=Math.max(0,(g.flick||0)-dt);
  if(g.ph==='end')return;
  if(g.cd>0){g.cd-=dt;if(g.cd<=0)say('Vez de '+g.ps[0].name);return;}
  g.phT+=dt;const p=g.ps[g.cur];
  if(g.ph==='aim'){
    if(p.bot){p.ai.t-=dt;if(p.ai.t<=0)shoot(g,p,p.ai.pw);}
    else{const c=inputs&&inputs[p.id],j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)&&Array.isArray(c.b[0])?c.b[0]:[0,0,0];
      const jx=(+j[0]||0)/100,jy=(+j[1]||0)/100;if(Math.hypot(jx,jy)>.3)p.aim=Math.atan2(jy,jx);
      if(p.lp==null){p.lp=b[0]|0;p.lr=b[1]|0;}if((b[0]|0)>p.lp)p.lp=b[0]|0;
      if((b[1]|0)>p.lr){p.lr=b[1]|0;if(g.phT>.3)shoot(g,p,clamp((+b[2]||0)/1200,.12,1));}
      else if(g.phT>TURN)shoot(g,p,.5);}
    return;}
  if(g.ph==='roll'){const N=4,h=dt/N;
    for(let it=0;it<N;it++){g.ms.forEach(m=>{const v=Math.hypot(m.vx,m.vy);if(v>0){const nv=Math.max(0,v-(260+1.1*v)*h);m.vx*=nv/v;m.vy*=nv/v;m.x+=m.vx*h;m.y+=m.vy*h;m.sw+=v*h*.05;
          if(m.x-m.r<FX0){m.x=FX0+m.r;m.vx=Math.abs(m.vx)*.4;}if(m.x+m.r>FX1){m.x=FX1-m.r;m.vx=-Math.abs(m.vx)*.4;}
          if(m.y-m.r<FY0){m.y=FY0+m.r;m.vy=Math.abs(m.vy)*.4;}if(m.y+m.r>FY1){m.y=FY1-m.r;m.vy=-Math.abs(m.vy)*.4;}}});
      for(let a=0;a<g.ms.length;a++)for(let c=a+1;c<g.ms.length;c++){const A=g.ms[a],B=g.ms[c],dx=B.x-A.x,dy=B.y-A.y,D=Math.hypot(dx,dy),rr=A.r+B.r;if(D>=rr||D===0)continue;
        const nx=dx/D,ny=dy/D,ov=rr-D,im=1/A.m+1/B.m;A.x-=nx*ov*(1/A.m)/im;A.y-=ny*ov*(1/A.m)/im;B.x+=nx*ov*(1/B.m)/im;B.y+=ny*ov*(1/B.m)/im;
        const vr=(A.vx-B.vx)*nx+(A.vy-B.vy)*ny;if(vr<=0)continue;const J=1.9*vr/im;A.vx-=J/A.m*nx;A.vy-=J/A.m*ny;B.vx+=J/B.m*nx;B.vy+=J/B.m*ny;
        if(vr>40)snd('clk',vr);
        const me=p.sh;if((A===me&&B.kind==='s')||(B===me&&A.kind==='s')){const o=A===me?B:A;g.kill[o.own]=1;}}}
    if(g.ms.every(m=>Math.hypot(m.vx,m.vy)<4)||g.phT>9){g.ms.forEach(m=>{m.vx=m.vy=0;});resolve(g);}}
  if(g.t>TIME+3)finish(g);
}
function resolve(g){const p=g.ps[g.cur];let got=0;
  g.ms.filter(m=>m.kind==='t'&&!inTri(m.x,m.y)).forEach(m=>{g.ms.splice(g.ms.indexOf(m),1);p.cnt++;got++;g.fx.push({x:m.x,y:m.y,c:m.c,to:p.ix,t:0});});
  if(got){float(g,p.sh.x,p.sh.y-50,got>1?'+'+got+' BOLINHAS!':'+1 BOLINHA',p.col);snd('get');say(got>1?'Que jogada!':'Tirou uma!');}
  Object.keys(g.kill).forEach(k=>{const v=g.ps[+k];if(!v)return;float(g,v.sh.x,v.sh.y-50,'MATOU!','#FF6A6A');snd('kill');say('Matou a búlica de '+v.name+'!');
    if(v.cnt>0){v.cnt--;p.cnt++;g.fx.push({x:v.sh.x,y:v.sh.y,c:GC[0],to:p.ix,t:0});}v.sh.x=homeX(g,v.ix);v.sh.y=LINE;got++;});
  if(inTri(p.sh.x,p.sh.y)){p.sh.x=homeX(g,p.ix);p.sh.y=LINE;}
  // não deixa búlicas encavaladas na risca
  g.ps.forEach(q=>g.ps.forEach(o=>{if(o!==q&&d2(o.sh.x,o.sh.y,q.sh.x,q.sh.y)<RS*2)o.sh.x=homeX(g,o.ix);}));
  if(!g.ms.some(m=>m.kind==='t'))return finish(g);
  if(got&&g.streak<3){float(g,800,FY0+80,'JOGA DE NOVO!','#fff');}else{if(got)float(g,800,FY0+80,'PASSA A VEZ','#fff');got=0;g.streak=0;g.cur=(g.cur+1)%g.ps.length;}
  turnStart(g);if(!got)say('Vez de '+g.ps[g.cur].name);}
function finish(g){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);const w=rank(g)[0];if(w)say(w.name+' ganhou as bolinhas!');}
let lastClk=0;
function snd(k,v){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='clk'){if(t-lastClk<.04)return;lastClk=t;tone(t,.04,'square',2200+Math.random()*900,0,clamp(v/2500,.03,.14));tone(t,.05,'sine',3400,0,clamp(v/4000,.02,.08));}
  else if(k==='flick')noise(t,.05,'highpass',3000,.8,.06,.001);
  else if(k==='get')[784,988,1175].forEach((f,i)=>tone(t+i*.07,.1,'triangle',f,0,.08));
  else if(k==='kill'){tone(t,.12,'square',500,150,.1);tone(t+.1,.15,'square',300,100,.08);}}

// ---------- desenho ----------
function marble(R,x,y,r,c,sw){ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.arc(x+3,y+4,r,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(x,y,r-1,0,Math.PI*2);ctx.clip();ctx.translate(x,y);ctx.rotate(sw||0);ctx.fillStyle='rgba(255,255,255,.45)';ctx.fillRect(-r,-2,r*2,4);ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(-r,r*.45,r*2,r);ctx.restore();
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
  R(x-r*.5,y-r*.6,r*.35,r*.35,'rgba(255,255,255,.9)');}
function chipPos(g,i){const n=g.ps.length,w=300;return{x:CW/2+(i-(n-1)/2)*(w+16),y:58,w};}
function render(g,dt,names){
  const top=6,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,nm=names||{},C=window.Crab;
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,10));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1a1410';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  // chão de terra batida com grama nas beiradas
  R(0,0,CW,CH,'#5aa03a');for(let i=0;i<200;i++)R((i*733)%CW,(i*397)%CH,4,4,i%2?'#4a8a30':'#6ab048');
  R(FX0-20,FY0-20,FX1-FX0+40,FY1-FY0+40,'#b8885a');R(FX0,FY0,FX1-FX0,FY1-FY0,'#c89868');
  for(let i=0;i<420;i++){const x=FX0+(i*733)%(FX1-FX0),y=FY0+((i*397)%(FY1-FY0));R(x,y,(i%3)+2,3,i%2?'#b4845a':'#d8ac7c');}
  if(window.SPR){[[60,200],[60,520],[1540,260],[1540,640],[90,820],[1500,840]].forEach(([x,y],i)=>SPR.draw(ctx,'town',[3,4,15,16,29,17][i],x,y,4));}
  // triângulo riscado e a risca
  ctx.lineCap='round';ctx.strokeStyle='#7a5434';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(TV[0][0],TV[0][1]);ctx.lineTo(TV[1][0],TV[1][1]);ctx.lineTo(TV[2][0],TV[2][1]);ctx.closePath();ctx.stroke();
  ctx.strokeStyle='rgba(255,230,190,.35)';ctx.lineWidth=2;ctx.stroke();
  for(let x=FX0+30;x<FX1-30;x+=34)R(x,LINE+RS+6,20,5,'#7a5434');
  // jogadores agachados atrás da risca
  g.ps.forEach((p,i)=>{const x=homeX(g,i),y=846;if(C&&C.SP&&C.SP.ppl){const P=C.SP.ppl[(i*3)%C.SP.ppl.length];C.spr(P[0],P[1],x,y,3.4,false);}
    ctx.fillStyle=p.col;ctx.beginPath();ctx.ellipse(x,y+24,22,7,0,0,Math.PI*2);ctx.fill();});
  // bolinhas
  g.ms.slice().sort((a,c)=>a.y-c.y).forEach(m=>{if(m.kind==='s'){ctx.fillStyle=PC[m.own];ctx.globalAlpha=.55;ctx.beginPath();ctx.ellipse(m.x,m.y+m.r,m.r+6,5,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
    marble(R,m.x,m.y,m.r,m.c,m.sw);});
  // mira, dedo e quem joga
  const p=g.ps[g.cur];
  if(g.ph==='aim'&&g.cd<=0){const s=p.sh,a=p.aim,pul=.5+.5*Math.sin(g.t*6);
    ctx.strokeStyle='rgba(255,255,255,'+(.5+pul*.4)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x,s.y,s.r+7,0,Math.PI*2);ctx.stroke();
    for(let i=1;i<=10;i++)R(s.x+Math.cos(a)*(s.r+8+i*24)-3,s.y+Math.sin(a)*(s.r+8+i*24)-3,6,6,'rgba(255,255,255,'+(.95-i*.08)+')');
    ctx.save();ctx.translate(s.x,s.y);ctx.rotate(a);R(-s.r-30,-9,26,18,'#e8b48a');R(-s.r-12,-6,10,12,'#f0c49a');R(-s.r-34,-11,8,22,'#c8946a');ctx.restore();}
  else if(g.flick>0){const s=p.sh;ctx.save();ctx.translate(homeX(g,p.ix),LINE);ctx.rotate(p.aim);R(-RS-30+g.flick*-40,-9,26,18,'#e8b48a');ctx.restore();void s;}
  g.fx.forEach(f=>{const c=chipPos(g,f.to),e=f.t*f.t*(3-2*f.t),x=f.x+(c.x-110-f.x)*e,y=f.y+(c.y-f.y)*e-Math.sin(f.t*Math.PI)*120;marble(R,x,y,RT,f.c,0);});
  g.fl.forEach(f=>{ctx.globalAlpha=clamp(f.t/.4,0,1);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='40px Bungee, Inter';ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.65)';const y=f.y-(1.5-f.t)*30;ctx.strokeText(f.txt,f.x,y);ctx.fillStyle=f.col;ctx.fillText(f.txt,f.x,y);ctx.globalAlpha=1;});
  // placar: um chip por jogador
  g.ps.forEach((q,i)=>{const c=chipPos(g,i),on=i===g.cur&&g.ph!=='end';R(c.x-c.w/2,c.y-30,c.w,60,on?'rgba(0,0,0,.8)':'rgba(0,0,0,.55)');if(on){ctx.strokeStyle=q.col;ctx.lineWidth=4;ctx.strokeRect(c.x-c.w/2,c.y-30,c.w,60);}
    marble(R,c.x-c.w/2+30,c.y,13,q.col,0);ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='800 22px Inter';ctx.fillStyle=q.col;ctx.fillText(q._nm,c.x-c.w/2+54,c.y);
    ctx.textAlign='right';ctx.font='30px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(q.cnt,c.x+c.w/2-14,c.y+2);});
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(g.ph==='aim'&&g.cd<=0){const left=Math.max(0,Math.ceil(TURN-g.phT));ctx.font='22px Bungee, Inter';ctx.font='18px Bungee, Inter';const m='VEZ DE '+p._nm.toUpperCase()+(p.bot?'':' · '+left+'s');ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(m,CW/2+2,LINE+48+2);ctx.fillStyle=p.col;ctx.fillText(m,CW/2,LINE+48);}
  if(g.cd>0){ctx.font='110px Bungee, Inter';ctx.lineWidth=12;ctx.strokeStyle='rgba(0,0,0,.6)';const n=String(Math.ceil(g.cd));ctx.strokeText(n,CW/2,CH/2);ctx.fillStyle='#FFD43B';ctx.fillText(n,CW/2,CH/2);
    ctx.font='28px Bungee, Inter';ctx.fillStyle='#fff';const m='TIRE AS BOLINHAS DO TRIÂNGULO!';ctx.strokeText(m,CW/2,CH/2+90);ctx.fillText(m,CW/2,CH/2+90);}
  if(g.ph==='end'){R(0,0,CW,CH,'rgba(0,0,0,.55)');const w=rank(g)[0];ctx.font='60px Bungee, Inter';ctx.fillStyle=w.col;ctx.fillText(w._nm.toUpperCase()+' VENCEU!',CW/2,CH/2-20);ctx.font='32px Bungee, Inter';ctx.fillStyle='#fff';ctx.fillText(w.cnt+' bolinhas',CW/2,CH/2+46);}
}
function rank(g){return g.ps.slice().sort((a,c)=>c.cnt-a.cnt||a.ix-c.ix).map(p=>Object.assign(p,{score:p.cnt}));}
function cx(g){const pl={},cur=g.ps[g.cur];g.ps.forEach(p=>{if(p.bot)return;pl[p.id]={l:p===cur&&g.ph==='aim'?'🎯 SUA VEZ: mira no joystick, segura JOGAR e solta':'👀 vez de '+(cur._nm||cur.name),c:p.col};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ps.map(p=>(p._nm||p.name)+' '+p.cnt).join(' · ')};}
window.Gude={create,step,render,rank,cx,BTNS:[{l:'JOGAR',c:'#FF8A3D',t:'charge',ms:1200}]};
})();
