// ===== Corrida de Canoa =====
// Jogo de TV: cada jogador rema alternando REMA ESQ / REMA DIR e desvia dos troncos até a chegada.
// Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, sWhistle, AC. Sprites vêm de window.Crab (atlas Kenney CC0).
'use strict';
(function(){
const CW=1600,CH=900,L=16000,TIME=150,BT=170,BB=730,CR=24,AFTER=20;
const COLS=['#FF5A5A','#4DA3FF','#FFD43B','#7CFF6B','#FF8AD8','#B98CFF','#FF9F40','#4DFFE0'];
let seed=1;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};
const dist=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);

function makeTrack(){seed=Math.floor(Math.random()*200000)+1;const ob=[];
  for(let x=1100;x<L-500;x+=230+rnd()*170){const r=rnd(),y=BT+50+rnd()*(BB-BT-100);
    if(r<.42)ob.push({k:'log',x,y,w:150+rnd()*70,h:34,vy:rnd()<.35?(rnd()<.5?-1:1)*(40+rnd()*50):0});
    else if(r<.68)ob.push({k:'rock',x,y,r:26+rnd()*14});
    else if(r<.82)ob.push({k:'pool',x,y,r:62});
    else ob.push({k:'boost',x,y,w:240,h:90});
    if(rnd()<.35){const y2=BT+50+rnd()*(BB-BT-100);if(Math.abs(y2-y)>140)ob.push({k:'rock',x:x+40,y:y2,r:24+rnd()*10});}}
  const trees=[];for(let x=0;x<L+CW;x+=90+rnd()*160)trees.push({x,top:rnd()<.5,t:Math.floor(rnd()*8),o:rnd()*40});
  const streaks=[];for(let i=0;i<260;i++)streaks.push({x:rnd()*(L+CW),y:BT+20+rnd()*(BB-BT-40),w:20+rnd()*50});
  return{ob,trees,streaks};}

function create(players){
  const N=players.length,tr=makeTrack();
  const g={t:0,cd:3.4,ph:'play',cam:0,fl:[],said:{},order:[],firstT:0,...tr,
    ps:[]};
  // dois por canoa: o 1º rema na esquerda, o 2º na direita
  const nC=Math.ceil(N/2);for(let i=0;i<nC;i++){const rw=[players[2*i],players[2*i+1]].filter(Boolean).map((p,s)=>({id:p.id,name:p.name,bot:!!p.bot,lp:null,ix:2*i+s}));
    g.ps.push({id:'c'+i,rw,name:rw.map(r=>r.name).join(' & '),bot:rw.every(r=>r.bot),col:COLS[i%COLS.length],x:180,y:BT+(BB-BT)*(i+1)/(nC+1),vx:0,vy:0,
      side:0,lastS:-9,anim:[0,0],stun:0,spin:0,tcd:0,boostT:0,done:0,ai:{t:0,ny:0,rate:4.3+Math.random()*1.1}});}
  return g;
}
function float(g,x,y,txt,col){g.fl.push({x,y,txt,col:col||'#fff',t:1.3});}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='row'){noise(t,.12,'bandpass',900,1.2,.07,.01);}
  else if(k==='row2'){noise(t,.12,'bandpass',650,1.2,.07,.01);}
  else if(k==='hit'){tone(t,.2,'sine',120,45,.28);noise(t,.12,'lowpass',700,.7,.15);}
  else if(k==='pool'){tone(t,.6,'sine',500,120,.08);}
  else if(k==='boost'){tone(t,.25,'triangle',400,900,.07);}
  else if(k==='go'){tone(t,.35,'square',880,0,.08);}
  else if(k==='beep'){tone(t,.15,'square',440,0,.07);}
  else if(k==='finish'){[0,.1,.2,.3].forEach((d,i)=>tone(t+d,.18,'triangle',660+i*170,0,.09));}}

function stroke(g,p,s){if(p.stun>0||p.done)return;const since=g.t-p.lastS,alt=s!==p.side;
  const q=Math.min(1,since/.17),imp=(alt?100:28)*q;p.vx+=imp;p.vy+=(s===0?18:-18)*q*.5;
  p.side=s;p.lastS=g.t;p.anim[s]=.22;if(s===0)snd('row');else snd('row2');}
function hitStop(g,p,txt){if(p.stun>0)return;p.vx=-90;p.stun=.6;float(g,p.x,p.y-46,txt,'#FF8A3D');snd('hit');}

function botInput(g,p,dt){const ai=p.ai,inp={jy:0,s:[0,0],turbo:false};
  ai.t-=dt;if(ai.t<=0){ai.t=.25;
    let best=p.y,bs=-1e9;for(let k=0;k<9;k++){const cy=BT+40+k*(BB-BT-80)/8;let sc=-Math.abs(cy-p.y)*.35;
      g.ob.forEach(o=>{const dx=o.x-p.x;if(dx<-40||dx>520)return;const w=1-dx/600;
        if(o.k==='boost'){if(Math.abs(cy-o.y)<o.h/2)sc+=120*w;return;}
        const rad=o.k==='log'?o.h/2+o.w*.0:o.r;const oy=o.k==='log'?o.y+o.vy*(dx/400):o.y;
        if(Math.abs(cy-oy)<rad+46+(o.k==='pool'?30:0))sc-=900*w;});
      if(sc>bs){bs=sc;best=cy;}}ai.ny=best;}
  inp.jy=clamp((ai.ny-p.y)/90,-1,1);
  ai.acc=(ai.acc||0)+dt*ai.rate;if(ai.acc>=1){ai.acc-=1;inp.s[p.side?0:1]=1;}
  if(p.tcd<=0&&Math.random()<dt*.25)inp.turbo=true;
  return inp;}

function step(g,dt,inputs){
  if(g.ph!=='play')return;
  g.fl.forEach(f=>{f.t-=dt;f.y-=dt*30;});g.fl=g.fl.filter(f=>f.t>0);
  if(g.cd>0){const before=Math.ceil(g.cd);g.cd-=dt;const now=Math.ceil(g.cd);
    if(now!==before){if(now>0)snd('beep');else{snd('go');if(typeof narrate==='function')narrate('Rema!');}}
    g.ps.forEach(p=>p.rw.forEach(r=>{if(!r.bot){const c=inputs[r.id],b=c&&Array.isArray(c.b)?c.b:[];r.lp=[0,1].map(k=>Array.isArray(b[k])?(b[k][0]|0):0);}}));
    return;}
  g.t+=dt;
  g.ob.forEach(o=>{if(o.k==='log'&&o.vy){o.y+=o.vy*dt;if(o.y<BT+30||o.y>BB-30){o.vy*=-1;o.y=clamp(o.y,BT+30,BB-30);}}});
  g.ps.forEach(p=>{
    p.stun=Math.max(0,p.stun-dt);p.tcd=Math.max(0,p.tcd-dt);p.spin=Math.max(0,p.spin-dt);p.anim[0]=Math.max(0,p.anim[0]-dt);p.anim[1]=Math.max(0,p.anim[1]-dt);
    const bi=p.rw.some(r=>r.bot)?botInput(g,p,dt):null,inp={jy:0,s:[0,0],turbo:false};let hj=0,hn=0;
    p.rw.forEach((r,s)=>{
      if(r.bot){if(p.bot){inp.s[s]=bi.s[s];}
        else if(g.t-p.lastS>(p.side!==s?.16:.75))inp.s[s]=1; // acompanha o parceiro
        return;}
      const c=inputs[r.id],j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)?c.b:[],cnt=k=>Array.isArray(b[k])?(b[k][0]|0):0;
      const now=[cnt(0),cnt(1)];if(!r.lp)r.lp=now.slice();
      inp.s[s]=Math.min(3,Math.max(0,now[0]-r.lp[0]));if(now[1]!==r.lp[1])inp.turbo=true;r.lp=now;hj+=clamp((+j[1]||0)/100,-1,1);hn++;});
    inp.jy=hn?clamp(hj/hn,-1,1):bi.jy;if(p.bot&&bi.turbo)inp.turbo=true;
    if(p.done){p.vx+=(120-p.vx)*Math.min(1,dt*2);p.vy*=.9;p.x+=p.vx*dt;p.y=clamp(p.y+p.vy*dt,BT+CR,BB-CR);return;}
    // remadas (se vierem as duas juntas, conta alternado)
    const order=p.side===0?[1,0]:[0,1];for(let r=0;r<3;r++)order.forEach(s=>{if(inp.s[s]>r)stroke(g,p,s);});
    if(inp.turbo&&p.tcd<=0&&p.stun<=0){p.tcd=6;p.vx+=360;p.boostT=.8;float(g,p.x,p.y-46,'FORÇA!','#B98CFF');snd('boost');}
    p.boostT=Math.max(0,p.boostT-dt);
    const steer=p.stun>0?0:inp.jy;p.vy+=(steer*260-p.vy)*Math.min(1,dt*6);
    p.vx+=60*dt;p.vx*=Math.exp(-.9*dt);p.vx=clamp(p.vx,-200,p.boostT>0?900:640);
    // obstáculos
    g.ob.forEach(o=>{const dx=o.x-p.x;if(dx<-300||dx>300)return;
      if(o.k==='log'){for(let k=-1;k<=1;k++){const cx_=p.x+k*28,nx=clamp(cx_,o.x-o.w/2,o.x+o.w/2),ny=clamp(p.y,o.y-o.h/2,o.y+o.h/2);
          if(dist(cx_,p.y,nx,ny)<14){if(p.x<o.x-o.w/2+10){p.x=o.x-o.w/2-44;hitStop(g,p,'TRONCO!');}else{p.y+=p.y<o.y?-6:6;}break;}}}
      else if(o.k==='rock'){const d=dist(p.x+28,p.y,o.x,o.y);if(d<o.r+14){const a=Math.atan2(p.y-o.y,p.x+28-o.x);p.x=o.x+Math.cos(a)*(o.r+14)-28;p.y=o.y+Math.sin(a)*(o.r+14);if(Math.cos(a)<0)hitStop(g,p,'PEDRA!');}}
      else if(o.k==='pool'){const d=dist(p.x,p.y,o.x,o.y);if(d<o.r){p.vx*=Math.exp(-2.6*dt);const a=Math.atan2(p.y-o.y,p.x-o.x);p.vy+=Math.cos(a)*140*dt*6;p.x+=-Math.sin(a)*90*dt;
          if(p.spin<=0){p.spin=1;float(g,p.x,p.y-46,'REDEMOINHO!','#7FE3FF');snd('pool');}}}
      else if(o.k==='boost'){if(Math.abs(p.x-o.x)<o.w/2&&Math.abs(p.y-o.y)<o.h/2){p.vx+=520*dt;if(!p.bz){p.bz=1;snd('boost');}}else if(Math.abs(p.x-o.x)>o.w)p.bz=0;}});
    p.x+=p.vx*dt;p.y=clamp(p.y+p.vy*dt,BT+CR,BB-CR);
    if(p.x>=L){p.done=1;g.order.push(p.id);const pos=g.order.length;float(g,p.x-60,p.y-50,pos+'º LUGAR!','#7CFF6B');snd('finish');
      if(pos===1){g.firstT=g.t;if(typeof narrate==='function')narrate(p.name+' chegou primeiro!');}}
  });
  // canoa × canoa
  for(let i=0;i<g.ps.length;i++)for(let k=i+1;k<g.ps.length;k++){const a=g.ps[i],b=g.ps[k];if(a.done||b.done)continue;
    const dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)<84&&Math.abs(dy)<CR*2){const o=(CR*2-Math.abs(dy))/2+.5,s=dy>=0?1:-1;a.y-=s*o;b.y+=s*o;const m=(a.vx+b.vx)/2;a.vx+=(m-a.vx)*.15;b.vx+=(m-b.vx)*.15;}}
  // câmera segue quem vai na frente; quem fica pra trás é puxado pela correnteza
  const alive=g.ps.filter(p=>!p.done),lead=alive.length?Math.max(...alive.map(p=>p.x)):L;
  const tgt=clamp(lead-CW*.62,0,L-CW+260);g.cam+=(tgt-g.cam)*Math.min(1,dt*4);
  alive.forEach(p=>{if(p.x<g.cam+70){p.x=g.cam+70;if(p.vx<120)p.vx=120;if(!p.dragT||g.t-p.dragT>3){p.dragT=g.t;float(g,p.x+40,p.y-46,'ACORDA!','#FFD43B');}}});
  // fim
  const humans=g.ps.filter(p=>!p.bot);
  if(g.t>=TIME||(g.order.length&&g.t-g.firstT>=AFTER)||g.ps.every(p=>p.done)||(humans.length&&humans.every(p=>p.done)&&g.t-g.firstT>4)){
    g.ph='end';if(typeof sWhistle==='function')sWhistle(3);const w=rank(g)[0];if(w&&typeof narrate==='function')narrate(w.name+' é o rei do rio!');}
  if(!g.said.half&&g.ps.some(p=>p.x>L/2)){g.said.half=1;if(typeof narrate==='function')narrate('Metade da corrida!');}
}
function rank(g){return g.ps.slice().sort((a,b)=>{const ia=g.order.indexOf(a.id),ib=g.order.indexOf(b.id);
  if(ia>=0||ib>=0)return(ia<0?99:ia)-(ib<0?99:ib);return b.x-a.x;}).map((p,i)=>Object.assign(p,{score:g.ps.length-i,pos:i+1}));}

// ---------- desenho ----------
const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function drawCanoe(g,p,k,i){const C=window.Crab,x=p.x-g.cam,y=p.y,sp=p.spin>0?Math.sin(p.spin*20)*.35:0;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(sp);
  R(-48,10,96,8,'rgba(0,0,0,.25)');
  // remos
  [0,1].forEach(s=>{const a=p.anim[s]>0?1-p.anim[s]/.22:0,sy=s===0?-1:1,px_=(s?-10:28)-a*34;
    R(px_-3,sy*10-(sy<0?24:0),6,24,'#6b4a18');R(px_-7,sy*(10+20)-(sy<0?10:0),14,10,'#8b5a28');
    if(p.anim[s]>0){ctx.fillStyle='#e8f6ff';ctx.fillRect(px_-14,sy*34-3,8,6);ctx.fillRect(px_+8,sy*30-3,6,6);}});
  // casco
  R(-44,-12,88,24,'#5c3712');R(-48,-8,96,16,'#5c3712');R(-40,-8,80,16,'#a8692f');R(-44,-4,88,8,'#a8692f');R(-36,-4,72,8,'#7a4a1e');
  R(-40,-12,80,4,p.col);
  // remador (só a metade de cima aparece)
  ctx.save();ctx.beginPath();ctx.rect(-44,-50,88,48);ctx.clip();p.rw.forEach((r,s)=>{const P=C.SP.ppl[r.ix%C.SP.ppl.length];C.spr(P[0],P[1],s?-18:20,-14,2.6,false);});ctx.restore();
  R(-36,-4,72,4,'#5c3712');
  ctx.restore();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 17px Inter';const nm=p._nm||p.name;ctx.font='800 15px Inter';const tw=ctx.measureText(nm).width+12;
  R(x-tw/2,y-74,tw,21,'rgba(0,0,0,.55)');ctx.fillStyle=p.col;ctx.fillText(nm,x,y-63);
  if(p.stun>0){ctx.font='18px serif';for(let s=0;s<3;s++){const a=g.t*6+s*2.1;ctx.fillText('⭐',x+Math.cos(a)*22,y-44+Math.sin(a)*6);}}
  if(p.boostT>0){ctx.fillStyle='#e8f6ff';for(let s=0;s<4;s++)ctx.fillRect(Math.round(x-60-s*14),Math.round(y-8+((s*7+g.t*40)%16)),10,4);}}
function render(g,dt,names){
  const C=window.Crab;if(!C||!C.ATL.complete)return;
  const top=54,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,cam=g.cam,t=g.t;
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#10230f';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;ctx.lineJoin='round';
  ctx.save();ctx.beginPath();ctx.rect(0,0,CW,CH);ctx.clip();
  // margens (grama em blocos)
  const T=48,off=-(cam%T);for(let x=off;x<CW;x+=T)for(let y=0;y<CH;y+=T){if(y+T<=BT-10||y>=BB+10)ctx.drawImage(C.ATL,64,0,16,16,x,y,T,T);}
  R(0,BT-22,CW,22,'#d9b46a');R(0,BB,CW,22,'#d9b46a');R(0,BT-26,CW,4,'#5b8a3a');R(0,BB+22,CW,4,'#5b8a3a');
  // água
  R(0,BT,CW,BB-BT,'#2a7aa0');R(0,BT,CW,10,'#7fd0f0');R(0,BB-10,CW,10,'#246a8c');
  g.streaks.forEach(s=>{const sx=(s.x+t*40)%(L+CW)-cam;if(sx<-60||sx>CW)return;R(sx,s.y,s.w,4,'#4aa0c8');});
  // largada e chegada
  [[170,'#fff'],[L,'#fff']].forEach(([fx],n)=>{const x=fx-cam;if(x<-40||x>CW+40)return;for(let r=0;r*20<BB-BT;r++)for(let c=0;c<2;c++)R(x+c*20,BT+r*20,20,20,(r+c)%2?'#111':'#fff');
    ctx.font='22px Bungee, Inter';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(n?'CHEGADA':'LARGADA',x+20,BT-40);
    if(window.SPR){const fr=Math.floor(t*4)%2;[70,52,34,88].forEach((f,j)=>{const fx=x+(n?-150:90)+j*34;SPR.draw(ctx,'battle',f+fr,fx,BT-6,3.5,false,.5,1);SPR.draw(ctx,'battle',f+fr,fx,BB+70,3.5,false,.5,1);});
      if(!n)SPR.draw(ctx,'plat',85,x-60,BT-36,3,false,.5,1);}});
  // obstáculos
  g.ob.forEach(o=>{const x=o.x-cam;if(x<-300||x>CW+300)return;
    if(o.k==='boost'){const a=(t*3)%1;R(x-o.w/2,o.y-o.h/2,o.w,o.h,'rgba(127,227,255,.22)');ctx.fillStyle='#e8f6ff';
      for(let i=0;i<4;i++){const ax=x-o.w/2+((i/4+a)%1)*o.w;for(let s=0;s<4;s++){ctx.fillRect(Math.round(ax+s*4),Math.round(o.y-14+s*4),6,6);ctx.fillRect(Math.round(ax+s*4),Math.round(o.y+14-s*4),6,6);}}}
    else if(o.k==='pool'){for(let r=0;r<4;r++){const rr=o.r*(1-r*.22),a=t*(2.5+r)+r;ctx.fillStyle=r%2?'#1f5f80':'#3d92ba';
        for(let s=0;s<14;s++){const an=a+s*.45;ctx.fillRect(Math.round(x+Math.cos(an)*rr*(s/14))-4,Math.round(o.y+Math.sin(an)*rr*.7*(s/14))-4,8,8);}}}
    else if(o.k==='rock'&&window.SPR&&SPR.ok('battle')){const r=o.r;R(x-r,o.y+r*.55,r*2,6,'#e8f6ff');SPR.draw(ctx,'battle',5,x,o.y,r*2.7/16);}
    else if(o.k==='rock'){const r=o.r;R(x-r,o.y-r*.7,r*2,r*1.4,'#5d6470');R(x-r*.8,o.y-r*.9,r*1.6,r*1.8,'#5d6470');R(x-r*.6,o.y-r*.75,r*.9,r*.6,'#8a929e');R(x-r,o.y+r*.5,r*2,6,'#e8f6ff');}
    else if(o.k==='log'&&window.SPR&&SPR.ok('plat')){const w=o.w,h=o.h,S=2,T=36,n=Math.max(2,Math.round(w/T)),x0=x-n*T/2;R(x-w/2,o.y-h/2+8,w,h,'rgba(0,0,0,.25)');
      for(let i=0;i<n;i++)SPR.draw(ctx,'plat',i===0?90:i===n-1?92:91,x0+i*T+T/2,o.y,S);SPR.draw(ctx,'plat',124,x0+T*1.5,o.y-26,1.6);R(x0,o.y+h/2-2,n*T,4,'rgba(232,246,255,.6)');}
    else if(o.k==='log'){const w=o.w,h=o.h;R(x-w/2,o.y-h/2+4,w,h,'rgba(0,0,0,.25)');R(x-w/2,o.y-h/2,w,h,'#7a4a1e');R(x-w/2,o.y-h/2,w,6,'#a8692f');R(x-w/2,o.y+h/2-6,w,6,'#5c3712');
      R(x-w/2,o.y-h/2,12,h,'#c79a4a');R(x-w/2+4,o.y-6,4,12,'#7a4a1e');R(x+w/2-12,o.y-h/2,12,h,'#c79a4a');R(x+w*.1,o.y-h/2-8,6,10,'#5b8a3a');R(x+w*.1+6,o.y-h/2-12,8,6,'#7CB84a');}});
  // canoas
  const nm=names||{};g.ps.forEach((p,i)=>{p._nm=p.rw.map(r=>(nm[r.id]||r.name).slice(0,9)).join(' & ');if(p.x-cam>-80&&p.x-cam<CW+80)drawCanoe(g,p,k,i);});
  // árvores nas margens (por cima)
  g.trees.forEach(tr=>{const x=tr.x-cam;if(x<-60||x>CW+60)return;const y=tr.top?BT-60-tr.o:BB+70+tr.o;
    R(x-30,y+30,60,10,'rgba(0,0,0,.25)');if(tr.t>=3&&window.SPR){const D=[['town',3],['town',15],['battle',112],['town',29],['plat',126]][tr.t-3];SPR.draw(ctx,D[0],D[1],x,y,D[0]==='plat'?4:4.5);}
    else if(tr.t===2)C.spr(C.SP.bush[0],C.SP.bush[1],x,y,4.5);else{const s=C.SP.tree[tr.t];C.spr(s[0],s[1],x,y+(s[3]===32?-30:0),4.5,false,s[2],s[3]);}});
  g.fl.forEach(f=>{const x=f.x-cam;ctx.globalAlpha=clamp(f.t/.5,0,1);ctx.font='900 24px Inter';ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(f.txt,x,f.y);ctx.fillStyle=f.col;ctx.fillText(f.txt,x,f.y);ctx.globalAlpha=1;});
  if(g.cd>0){const n=Math.ceil(g.cd);ctx.font='120px Bungee, Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=12;ctx.strokeStyle='rgba(0,0,0,.6)';
    const tx=n>3?'':String(n);ctx.strokeText(tx,CW/2,CH/2);ctx.fillStyle='#FFD43B';ctx.fillText(tx,CW/2,CH/2);
    ctx.font='34px Bungee, Inter';ctx.fillStyle='#fff';ctx.strokeText('REMEM ALTERNADO COM SEU PARCEIRO!',CW/2,CH/2+110);ctx.fillText('REMEM ALTERNADO COM SEU PARCEIRO!',CW/2,CH/2+110);}
  else if(g.t<1){ctx.font='120px Bungee, Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=1-g.t;ctx.fillStyle='#7CFF6B';ctx.fillText('REMA!',CW/2,CH/2);ctx.globalAlpha=1;}
  ctx.restore();
  // placar na tela
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const left=Math.max(0,Math.ceil(g.order.length?AFTER-(g.t-g.firstT):TIME-g.t));ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(SW/2-70,6,140,40);ctx.font='22px Bungee, Inter';ctx.fillStyle=g.order.length||left<=10?'#FF5A5A':'#fff';
  ctx.fillText(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),SW/2,27);
  const Rk=rank(g);ctx.textAlign='left';ctx.font='800 14px Inter';
  Rk.forEach((p,i)=>{const y=12+i*22;ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(56,y,230,20);ctx.fillStyle=p.col;ctx.fillText((i+1)+'º',62,y+11);ctx.fillStyle='#fff';ctx.fillText((p._nm||p.name).slice(0,20),88,y+11);});
  // barra de progresso
  const bx=SW/2+90,bw=Math.min(300,SW-bx-70);if(bw>80){ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(bx,20,bw,14);ctx.fillStyle='#fff';ctx.fillRect(bx+bw-3,16,3,22);
    g.ps.forEach(p=>{ctx.fillStyle=p.col;ctx.fillRect(Math.round(bx+clamp(p.x/L,0,1)*(bw-8)),18,8,18);});}
}
function cx(g){const pl={},Rk=rank(g);
  Rk.forEach((p,i)=>p.rw.forEach((r,s)=>{if(!r.bot)pl[r.id]={l:'🛶 REMO '+(s?'DIR':'ESQ')+' · '+(i+1)+'º · '+Math.min(100,Math.round(p.x/L*100))+'%',c:p.col};}));
  const left=Math.max(0,Math.ceil(g.order.length?AFTER-(g.t-g.firstT):TIME-g.t));
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ph==='end'?'Fim! '+(Rk[0]?Rk[0].name+' venceu':''):g.cd>0?'Prepara…':(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))};}
window.Canoa={L,create,step,render,rank,cx,BTNS:[{l:'REMAR',c:'#FF8A3D'},{l:'FORÇA!',c:'#B98CFF',cd:6}],TIME};
})();
