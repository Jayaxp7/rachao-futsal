// ===== Stop! (Adedanha) =====
// Jogo de TV: a TV sorteia a letra, cada um escreve no celular. Quem completar tudo aperta STOP! e os outros têm 5 s.
// Depois todo mundo confere no celular (marca o que não vale) e a TV pontua: 10 resposta única, 5 repetida. 5 rodadas.
// Usa do index.html: ctx, DPR, SW, SH, clamp, tone, noise, sndOk, narrate, sWhistle, AC. Visual em pixel art.
'use strict';
(function(){
const CW=1600,CH=900,ROUNDS=5,SPIN=3.2,WRITE=90,STOPCD=5,REVIEW=35,SCORE=8;
const CATS=['NOME','ANIMAL','LUGAR','FRUTA','OBJETO','PROFISSÃO'];
const LETTERS='ABCDEFGHIJLMNOPRSTUV';
const COLS=['#FF5A5A','#4DA3FF','#FFD43B','#7CFF6B','#FF8AD8','#B98CFF','#FF9F40','#4DFFE0'];
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9 ]/g,'').trim().replace(/\s+/g,' ');

function create(players){const g={t:0,ph:'spin',phT:0,round:0,used:[],fl:[],
  ps:players.slice(0,8).map((p,i)=>({id:p.id,name:p.name,ix:i,col:COLS[i%COLS.length],a:[],score:0,rs:0,cell:[],ok:0}))};
  newRound(g);return g;}
function newRound(g){g.round++;g.ph='spin';g.phT=0;g.stopBy=-1;g.stopT=0;g.veto={};
  const left=[...LETTERS].filter(l=>!g.used.includes(l));g.L=left[Math.floor(Math.random()*left.length)];g.used.push(g.L);
  g.ps.forEach(p=>{p.a=CATS.map(()=>'');p.rs=0;p.cell=[];p.ok=0;});snd('spin');}
const full=p=>CATS.every((_,i)=>norm(p.a[i]).length>=1);
// valor automático: começa com a letra e tem 2+ letras
const auto=(g,v)=>{const n=norm(v);return n.length>=2&&n[0]===g.L;};
function votes(g,pi,ci){return(g.veto[pi+'.'+ci]||0);}
function vetoed(g,pi,ci){const n=g.ps.length-1;if(n<1)return false;const v=votes(g,pi,ci);return v>0&&v>n/2;}
function lock(g){g.ph='review';g.phT=0;snd('stop');}
function score(g){CATS.forEach((_,ci)=>{const ok=g.ps.map(p=>auto(g,p.a[ci])&&!vetoed(g,p.ix,ci)?norm(p.a[ci]):null);
    g.ps.forEach((p,i)=>{const n=ok[i];const pts=!n?0:(ok.filter(x=>x===n).length>1?5:10);p.cell[ci]=pts;});});
  g.ps.forEach(p=>{p.rs=p.cell.reduce((a,b)=>a+b,0);p.score+=p.rs;});g.ph='score';g.phT=0;snd('score');
  const best=g.ps.slice().sort((a,b)=>b.rs-a.rs)[0];if(best&&typeof narrate==='function')narrate((best._nm||best.name)+' fez '+best.rs+' pontos!');}
function step(g,dt,inputs){g.t+=dt;g.phT+=dt;g.fl=g.fl.filter(f=>(f.t-=dt)>0);if(g.ph==='end')return;
  const S=p=>{const c=inputs&&inputs[p.id],s=c&&c.s;return s&&typeof s==='object'&&s.r===g.round?s:null;};
  if(g.ph==='spin'){if(g.phT>=SPIN){g.ph='write';g.phT=0;snd('go');if(typeof narrate==='function')narrate('Letra '+g.L+'!');}return;}
  if(g.ph==='write'){
    g.ps.forEach(p=>{const s=S(p);if(!s)return;if(Array.isArray(s.a)&&!(g.stopBy>=0&&g.stopT<=0))p.a=CATS.map((_,i)=>String(s.a[i]||'').slice(0,24));
      if(s.st===g.round&&g.stopBy<0&&full(p)){g.stopBy=p.ix;g.stopT=STOPCD;snd('stopcall');if(typeof narrate==='function')narrate('Stop! '+(p._nm||p.name)+' parou!');}});
    if(g.stopBy>=0){g.stopT-=dt;if(g.stopT<=0)lock(g);}
    else if(g.phT>=WRITE)lock(g);
    return;}
  if(g.ph==='review'){const vt={};g.ps.forEach(p=>{const s=S(p);p.ok=s&&s.ok===g.round?1:0;
      if(s&&Array.isArray(s.v))new Set(s.v.slice(0,60)).forEach(k=>{if(typeof k!=='string')return;const pi=+k.split('.')[0];if(pi===p.ix||!g.ps[pi])return;vt[k]=(vt[k]||0)+1;});});
    g.veto=vt;if(g.phT>=REVIEW||(g.phT>2&&g.ps.every(p=>p.ok)))score(g);return;}
  if(g.ph==='score'&&g.phT>=SCORE){if(g.round>=ROUNDS){g.ph='end';if(typeof sWhistle==='function')sWhistle(3);
      const w=rank(g)[0];if(w&&typeof narrate==='function')narrate((w._nm||w.name)+' é o campeão do Stop!');}else newRound(g);}
}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='spin'){for(let i=0;i<14;i++)tone(t+i*i*.012,.04,'square',700+i*20,0,.04);}
  else if(k==='go'){tone(t,.12,'square',660,0,.08);tone(t+.13,.25,'square',990,0,.08);}
  else if(k==='stopcall'){tone(t,.4,'sawtooth',300,120,.12);noise(t,.2,'lowpass',800,.7,.15);}
  else if(k==='stop'){tone(t,.25,'square',220,0,.1);tone(t+.25,.4,'square',165,0,.1);}
  else if(k==='score'){[523,659,784,1046].forEach((f,i)=>tone(t+i*.09,.14,'triangle',f,0,.08));}
  else if(k==='tick'){tone(t,.05,'square',1200,0,.04);}}

// ---------- pixel art ----------
function px(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
// pecinha de letra (tipo jogo de tabuleiro)
function letterTile(c,L,x,y,s,tilt){const P=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h));};
  c.save();c.translate(Math.round(x),Math.round(y));if(tilt)c.rotate(tilt);const h=s/2,p=s/16;
  P(-h+p,-h+p*2,s,s,'rgba(0,0,0,.3)');P(-h,-h+p,s,s-p*2,'#5a3a1a');P(-h+p,-h,s-p*2,s,'#5a3a1a');P(-h+p,-h+p,s-p*2,s-p*2,'#f0c870');
  P(-h+p,-h+p,s-p*2,p,'#ffe6a8');P(-h+p,h-p*2,s-p*2,p,'#c89848');P(h-p*2,-h+p,p,s-p*2,'#d8a858');
  c.font=Math.round(s*.62)+'px Bungee, Inter';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#4a2a10';c.fillText(L,0,p*.6);c.restore();}
function stopSign(x,y,s){const u=s/12;const rows=[[3,6],[2,8],[1,10],[0,12],[0,12],[0,12],[0,12],[0,12],[0,12],[1,10],[2,8],[3,6]];
  rows.forEach(([o,w],r)=>px(x-s/2+o*u-u*.5,y-s/2+r*u-u*.5,w*u+u,u,'#fff'));rows.forEach(([o,w],r)=>px(x-s/2+o*u,y-s/2+r*u,w*u,u,'#d6303a'));
  px(x-s/2+u,y-s/2+u*5.5,s-u*2,u*.4,'rgba(255,255,255,.18)');
  ctx.font=Math.round(s*.28)+'px Bungee, Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText('STOP',x,y+u*.3);}
function pencil(x,y,s,a){ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a||0);const u=s/10;
  px(-u*5,-u,u*7,u*2,'#FFD43B');px(-u*5,-u,u*7,u*.6,'#ffe88a');px(-u*6.5,-u,u*1.5,u*2,'#d6303a');px(-u*5.2,-u,u*.6,u*2,'#bbb');
  px(u*2,-u*.8,u*1.6,u*1.6,'#f0c890');px(u*3.6,-u*.4,u*1,u*.8,'#333');ctx.restore();}
function paper(){for(let i=0;i<CH/30;i++)px(0,i*30,CW,30,i%2?'#7a4a24':'#84522a');
  px(112,86,CW-224,CH-120,'rgba(0,0,0,.3)');px(100,74,CW-200,CH-110,'#f6efdc');
  for(let y=150;y<CH-50;y+=44)px(100,y,CW-200,3,'#a9c7e8');px(190,74,3,CH-110,'#e88');
  for(let x=150;x<CW-120;x+=70){px(x,62,18,26,'#555');px(x+3,64,12,20,'#bbb');}}

function render(g,dt,names){
  const top=6,k=Math.min(SW/CW,(SH-top-6)/CH),ox=(SW-CW*k)/2,oy=top+(SH-top-6-CH*k)/2,nm=names||{},t=g.t;
  g.ps.forEach(p=>p._nm=(nm[p.id]||p.name).slice(0,12));
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#2a160b';ctx.fillRect(0,0,SW,SH);
  ctx.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);ctx.imageSmoothingEnabled=false;ctx.textBaseline='middle';
  paper();
  // cabeçalho
  ctx.textAlign='left';ctx.font='26px Bungee, Inter';ctx.fillStyle='#2b3a67';ctx.fillText('STOP!',220,118);
  ctx.font='16px Bungee, Inter';ctx.fillStyle='#7a6a50';ctx.fillText('RODADA '+g.round+' DE '+ROUNDS,340,120);
  let left=0;if(g.ph==='write')left=g.stopBy>=0?Math.ceil(g.stopT):Math.ceil(WRITE-g.phT);else if(g.ph==='review')left=Math.ceil(REVIEW-g.phT);
  if(left>0){ctx.textAlign='right';ctx.font='28px Bungee, Inter';ctx.fillStyle=left<=10?'#d6303a':'#2b3a67';ctx.fillText(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),CW-130,118);}
  if(g.ph!=='spin'){letterTile(ctx,g.L,CW-300,118,64,Math.sin(t*2)*.05);}
  const C=window.Crab,x0=200,cw=(CW-130-x0-230)/CATS.length,y0=180,rh=Math.min(78,(CH-80-y0-40)/Math.max(1,g.ps.length));
  if(g.ph==='spin'){const sp=Math.max(0,1-g.phT/SPIN),idx=Math.floor((g.phT*(2+sp*30))*(1+sp*4))%LETTERS.length,L=g.phT>SPIN*.82?g.L:LETTERS[idx];
    ctx.textAlign='center';ctx.font='34px Bungee, Inter';ctx.fillStyle='#2b3a67';ctx.fillText('QUE LETRA VAI SER?',CW/2,250);
    letterTile(ctx,L,CW/2,480,240,g.phT>SPIN*.82?0:Math.sin(t*30)*.08);
    if(g.phT>SPIN*.82){ctx.font='24px Bungee, Inter';ctx.fillStyle='#d6303a';ctx.fillText('LETRA '+g.L+'!',CW/2,660);}
    else for(let i=0;i<5;i++)pencil(CW/2-300+i*150,700+Math.sin(t*8+i)*10,60,-.4);}
  else{
    // tabela: jogadores x categorias
    ctx.textAlign='center';ctx.font='17px Bungee, Inter';CATS.forEach((c,ci)=>{ctx.fillStyle='#2b3a67';ctx.fillText(c,x0+230+cw*ci+cw/2,y0-12);});
    px(x0,y0+2,CW-130-x0,4,'#2b3a67');
    g.ps.forEach((p,i)=>{const y=y0+14+i*rh,cy=y+rh/2;
      if(C&&C.SP&&C.SP.ppl){const P=C.SP.ppl[p.ix%C.SP.ppl.length];C.spr(P[0],P[1],x0+26,cy,2.4,false);}
      ctx.textAlign='left';ctx.font='800 22px Inter';ctx.fillStyle=p.col==='#FFD43B'?'#b08800':p.col;ctx.fillText(p._nm,x0+56,cy-(g.ph==='write'?0:10));
      if(g.ph!=='write'){ctx.font='800 15px Inter';ctx.fillStyle='#7a6a50';ctx.fillText(p.score+' pts'+(g.ph==='score'?'  (+'+p.rs+')':''),x0+56,cy+14);}
      if(g.ph==='review'&&p.ok){pencil(x0+200,cy,34,0);}
      CATS.forEach((c,ci)=>{const bx=x0+230+cw*ci+6,bw=cw-12,v=p.a[ci]||'';
        if(g.ph==='write'){const f=norm(v).length>0;px(bx,y+8,bw,rh-16,f?'#cdebc4':'rgba(43,58,103,.07)');
          if(f){pencil(bx+bw/2,cy,40,-.5+Math.sin(t*10+ci+i)*.15*(g.stopBy<0?1:0));}else{ctx.textAlign='center';ctx.font='800 22px Inter';ctx.fillStyle='rgba(43,58,103,.25)';ctx.fillText('…',bx+bw/2,cy);}}
        else{const ok=auto(g,v),ve=vetoed(g,p.ix,ci),vv=votes(g,p.ix,ci),n=norm(v);
          const rep=ok&&!ve&&g.ps.some(q=>q!==p&&auto(g,q.a[ci])&&!vetoed(g,q.ix,ci)&&norm(q.a[ci])===n);
          px(bx,y+8,bw,rh-16,!n?'rgba(43,58,103,.06)':(!ok||ve)?'#f3c4c4':rep?'#f6e2a0':'#cdebc4');
          ctx.textAlign='center';ctx.font='800 '+(v.length>11?15:19)+'px Inter';ctx.fillStyle=(!ok||ve)?'#a03030':'#2a2a2a';ctx.fillText(v?v.toUpperCase().slice(0,16):'—',bx+bw/2,cy-(g.ph==='score'?8:0));
          if((!ok||ve)&&n)px(bx+10,cy-1,bw-20,3,'#a03030');
          if(g.ph==='review'&&vv>0){ctx.font='800 13px Inter';ctx.fillStyle='#d6303a';ctx.fillText('✗'+vv,bx+bw-14,y+18);}
          if(g.ph==='score'){ctx.font='15px Bungee, Inter';ctx.fillStyle=p.cell[ci]===10?'#1f7a3a':p.cell[ci]===5?'#9a7000':'#a03030';ctx.fillText('+'+(p.cell[ci]||0),bx+bw/2,cy+16);}}});});
    // rodapé
    ctx.textAlign='center';ctx.font='18px Bungee, Inter';ctx.fillStyle='#2b3a67';
    const msg=g.ph==='write'?(g.stopBy>=0?'':'ESCREVAM NO CELULAR! QUEM COMPLETAR TUDO APERTA STOP!'):g.ph==='review'?'CONFIRAM NO CELULAR: MARQUEM O QUE NÃO VALE (PALAVRA ERRADA OU INVENTADA)':g.ph==='score'?'PONTUAÇÃO: 10 RESPOSTA ÚNICA · 5 REPETIDA · 0 VAZIA OU INVÁLIDA':'';
    ctx.fillText(msg,CW/2,CH-62);
    if(g.ph==='write'&&g.stopBy<0){const f=clamp(1-g.phT/WRITE,0,1);px(200,CH-92,(CW-330)*f,10,f<.15?'#d6303a':'#5aa0e0');}
    if(g.ph==='write'&&g.stopBy>=0){const sb=g.ps[g.stopBy],a=clamp((STOPCD-g.stopT)*4,0,1),sc=.6+.4*a;
      px(0,0,CW,CH,'rgba(0,0,0,'+(.35*a)+')');stopSign(CW/2,CH/2-40,300*sc);
      ctx.font='34px Bungee, Inter';ctx.textAlign='center';ctx.lineWidth=8;ctx.strokeStyle='rgba(0,0,0,.7)';const tx=(sb?sb._nm:'')+' PAROU! LÁPIS NO CHÃO EM '+Math.max(1,Math.ceil(g.stopT));
      ctx.strokeText(tx,CW/2,CH/2+160);ctx.fillStyle='#fff';ctx.fillText(tx,CW/2,CH/2+160);}}
  if(g.ph==='end'){px(0,0,CW,CH,'rgba(0,0,0,.6)');const R=rank(g);ctx.textAlign='center';ctx.font='60px Bungee, Inter';ctx.fillStyle='#FFD43B';ctx.fillText('FIM DO STOP!',CW/2,250);
    R.slice(0,3).forEach((p,i)=>{ctx.font='34px Bungee, Inter';ctx.fillStyle=['#FFD43B','#e0e0e0','#e0a060'][i];ctx.fillText((i+1)+'º  '+p._nm+'  '+p.score+' PTS',CW/2,380+i*70);});}
}
function rank(g){return g.ps.slice().sort((a,b)=>b.score-a.score);}
function cx(g){const pl={};const left=g.ph==='write'?(g.stopBy>=0?Math.max(0,Math.ceil(g.stopT)):Math.ceil(WRITE-g.phT)):g.ph==='review'?Math.ceil(REVIEW-g.phT):0;
  const R=rank(g);
  g.ps.forEach(p=>{const o={ph:g.ph,r:g.round,L:g.L||'',c:CATS,tl:left,sb:g.stopBy>=0?(g.ps[g.stopBy]._nm||g.ps[g.stopBy].name):'',pos:R.indexOf(p)+1,pts:p.score,rs:p.rs};
    if(g.ph==='review'){o.rv=[];g.ps.forEach(q=>{if(q===p)return;CATS.forEach((_,ci)=>{const v=q.a[ci];if(v&&auto(g,v))o.rv.push([q.ix+'.'+ci,ci,v.slice(0,24),q._nm||q.name]);});});}
    pl[p.id]={l:'✏️ '+(R.indexOf(p)+1)+'º · '+p.score+' pts',c:p.col,stop:o};});
  return{ph:g.ph==='end'?'end':'play',pl,sc:g.ph==='end'?'Fim! '+(R[0]?(R[0]._nm||R[0].name)+' venceu':''):'Rodada '+g.round+'/'+ROUNDS+(g.L&&g.ph!=='spin'?' · Letra '+g.L:'')};}
window.Stop={create,step,render,rank,cx,BTNS:[],letterTile,CATS};
})();
