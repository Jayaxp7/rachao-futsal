// ===== Torre de Taco (3D) =====
// Jogo de TV por turnos: cada um escolhe uma peça da torre, puxa devagar arrastando a faixa PUXAR no celular
// e a peça vai pro topo. Quem derrubar a torre perde. Física com cannon-es, desenho com three.js.
// Usa do index.html: SW, SH, DPR, clamp, tone, noise, sndOk, narrate, sWhistle, AC.
'use strict';
(function(){
const BL=3,BH=.6,BW=1,LEV=15,TURN=40,PXU=90,PULLV=3.2,G=-22;
const COLS=['#FF5A5A','#4DA3FF','#FFD43B','#7CFF6B','#FF8AD8','#B98CFF','#FF9F40','#4DFFE0'];
let THREE=null,CANNON=null,loading=null;
function load(){if(THREE)return Promise.resolve();if(loading)return loading;
  loading=Promise.all([import('https://unpkg.com/three@0.160.0/build/three.module.js'),import('https://unpkg.com/cannon-es@0.20.0/dist/cannon-es.js')])
    .then(([t,c])=>{THREE=t;CANNON=c;}).catch(e=>{loading=null;throw e;});return loading;}

// ---------- cena (uma só, reaproveitada) ----------
let R3=null;
function setup3(){if(R3)return R3;
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const cv=renderer.domElement;cv.style.cssText='position:fixed;inset:0;z-index:1;display:none';document.body.appendChild(cv);
  const hud=document.createElement('canvas');hud.style.cssText='position:fixed;inset:0;z-index:2;pointer-events:none;display:none';document.body.appendChild(hud);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#1c2a3a');scene.fog=new THREE.Fog('#1c2a3a',40,90);
  const cam=new THREE.PerspectiveCamera(45,16/9,.1,200);
  scene.add(new THREE.HemisphereLight('#fff4e0','#3a2a1a',.9));
  const sun=new THREE.DirectionalLight('#fff',1.6);sun.position.set(12,26,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:16,bottom:-6,near:1,far:70});scene.add(sun);
  // mesa
  const tex=woodTex('#7a4a1e','#5c3712',128,1);tex.repeat.set(4,4);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  const table=new THREE.Mesh(new THREE.CylinderGeometry(11,11,1,48),new THREE.MeshStandardMaterial({map:tex,roughness:.8}));table.position.y=-.5;table.receiveShadow=true;scene.add(table);
  const leg=new THREE.Mesh(new THREE.CylinderGeometry(1.4,2.2,14,16),new THREE.MeshStandardMaterial({color:'#4a2c10'}));leg.position.y=-8;scene.add(leg);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#2b3b2a'}));floor.rotation.x=-Math.PI/2;floor.position.y=-15;scene.add(floor);
  const mats=[0,1,2,3].map(i=>new THREE.MeshStandardMaterial({map:woodTex(['#e2b979','#d6a964','#e9c48c','#cf9f5a'][i],['#c79a4a','#b8843e','#cfa565','#a8742f'][i],64,0),roughness:.75}));
  R3={renderer,cv,hud,scene,cam,mats,last:0,geoX:new THREE.BoxGeometry(BL,BH,BW),geoZ:new THREE.BoxGeometry(BW,BH,BL),meshes:[]};
  (function watch(){requestAnimationFrame(watch);const on=performance.now()-R3.last<250;if((R3.cv.style.display!=='none')!==on){R3.cv.style.display=R3.hud.style.display=on?'block':'none';}})();
  return R3;}
function woodTex(a,b,n,big){const c=document.createElement('canvas');c.width=n;c.height=n/4|0||16;const x=c.getContext('2d');x.fillStyle=a;x.fillRect(0,0,c.width,c.height);
  for(let i=0;i<c.height;i+=2){x.fillStyle=b;x.globalAlpha=.25+Math.random()*.35;x.fillRect(0,i,c.width,1);}
  x.globalAlpha=.5;for(let i=0;i<6;i++){x.fillStyle=b;x.fillRect(Math.random()*c.width,Math.random()*c.height,4+Math.random()*10,1);}
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;return t;}

// ---------- jogo ----------
function lvY(l){return BH/2+l*BH;}
function slotPos(l,s){const ax=l%2?'z':'x',o=(s-1)*(BW+.004);return ax==='x'?{x:0,z:o,ax}:{x:o,z:0,ax};}
function create(players){
  const g={ph:'load',t:0,players:players.map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,col:COLS[i%COLS.length],pulled:0,lost:0})),
    turn:0,tT:TURN,sel:{l:3,s:1},ang:Math.PI/4,angT:Math.PI/4,blocks:[],st:'pick',pull:null,settle:0,msg:'',msgT:0,lp:{},navT:0,fallT:0,loser:-1,bot:{t:0}};
  load().then(()=>build(g)).catch(()=>{g.ph='err';g.msg='Não deu pra carregar o 3D (precisa de internet no notebook).';});
  return g;}
function build(g){setup3();
  const W=new CANNON.World({gravity:new CANNON.Vec3(0,G,0)});W.allowSleep=true;W.solver.iterations=60;
  const wood=new CANNON.Material('wood');W.defaultContactMaterial.friction=.5;W.defaultContactMaterial.restitution=0;
  W.addContactMaterial(new CANNON.ContactMaterial(wood,wood,{friction:.55,restitution:0,contactEquationStiffness:1e8,contactEquationRelaxation:3}));
  const tb=new CANNON.Body({mass:0,material:wood,shape:new CANNON.Box(new CANNON.Vec3(11,.5,11))});tb.position.set(0,-.5,0);W.addBody(tb);
  g.W=W;g.wood=wood;g.slips=[];
  R3.meshes.forEach(m=>R3.scene.remove(m));R3.meshes=[];g.blocks=[];
  for(let l=0;l<LEV;l++)for(let s=0;s<3;s++)addBlock(g,l,s,false);
  g.blocks.forEach(bk=>bk.b.position.y=lvY(bk.l));for(let i=0;i<300;i++)phys(g);
  g.blocks.forEach(bk=>{bk.y0=bk.b.position.y;bk.b.velocity.set(0,0,0);bk.b.angularVelocity.set(0,0,0);bk.b.sleep();});
  g.ph='play';g.st='pick';g.tT=TURN;turnStart(g,true);}
function phys(g){g.W.step(1/120);g.W.step(1/120);}
function addBlock(g,l,s,sleep,yy){const p=slotPos(l,s),ax=p.ax;
  const tight=.03+Math.random()*Math.random()*.22; // algumas peças ficam "presas"
  const slip=new CANNON.Material('slip'+g.blocks.length);g.W.addContactMaterial(new CANNON.ContactMaterial(slip,g.wood,{friction:tight,restitution:0,contactEquationStiffness:1e8,contactEquationRelaxation:3}));
  const he=ax==='x'?new CANNON.Vec3(BL/2,BH/2,BW/2):new CANNON.Vec3(BW/2,BH/2,BL/2);
  const b=new CANNON.Body({mass:1,material:g.wood,shape:new CANNON.Box(he),linearDamping:.08,angularDamping:.2,sleepSpeedLimit:.08,sleepTimeLimit:.4});
  b.position.set(p.x,yy!=null?yy+.01:lvY(l),p.z);g.W.addBody(b);if(sleep)b.sleep();
  const m=new THREE.Mesh(ax==='x'?R3.geoX:R3.geoZ,R3.mats[(l*3+s)%4].clone());m.castShadow=m.receiveShadow=true;R3.scene.add(m);R3.meshes.push(m);
  const bk={b,m,l,s,ax,y0:yy!=null?yy:lvY(l),alive:1,slip,i:g.blocks.length};g.blocks.push(bk);return bk;}
function at(g,l,s){return g.blocks.find(b=>b.alive&&b.l===l&&b.s===s&&b!==(g.pull&&g.pull.bk));}
function topLev(g){let t=-1;g.blocks.forEach(b=>{if(b.alive&&b.l>t)t=b.l;});return t;}
function countLev(g,l){return [0,1,2].filter(s=>at(g,l,s)).length;}
function maxPick(g){const t=topLev(g);return countLev(g,t)<3?t-2:t-1;}
function float(g,txt,col){g.msg=txt;g.msgC=col||'#fff';g.msgT=2.2;}
function snd(k){if(typeof sndOk!=='function'||!sndOk())return;const t=AC.currentTime;
  if(k==='tick')tone(t,.04,'square',900,0,.03);else if(k==='scrape')noise(t,.09,'bandpass',1800,2,.05,.01);
  else if(k==='place')tone(t,.12,'triangle',300,180,.12);else if(k==='turn')tone(t,.15,'sine',660,880,.06);
  else if(k==='fall'){noise(t,1.4,'lowpass',500,.6,.5,.02);[0,.12,.25,.4].forEach(d=>tone(t+d,.15,'sine',140-d*100,60,.2));}
  else if(k==='shake')noise(t,.25,'bandpass',300,1,.15,.01);}
function cur(g){return g.players[g.turn];}
function turnStart(g,first){const p=cur(g);g.st='pick';g.tT=TURN;g.pull=null;g.bot.t=1.2+Math.random();g.lp[p.id]=null;
  const mp=maxPick(g);if(!at(g,g.sel.l,g.sel.s)||g.sel.l>mp){g.sel.l=Math.min(mp,Math.max(0,Math.floor(mp*.4)));g.sel.s=[1,0,2].find(s=>at(g,g.sel.l,s))??1;fixSel(g,0);}
  if(!first){snd('turn');if(typeof narrate==='function'&&!p.bot)narrate('Vez de '+p.name);}}
function nextTurn(g){g.turn=(g.turn+1)%g.players.length;turnStart(g);}
function fixSel(g,dir){const mp=maxPick(g);let {l,s}=g.sel;l=clamp(l,0,mp);
  for(let k=0;k<=mp;k++){const ll=clamp(l+(dir||1)*k*(k%2?1:1),0,mp);const c=[s,1,0,2].find(x=>at(g,ll,x));if(c!==undefined){g.sel={l:ll,s:c};return;}
    const l2=clamp(l-(dir||1)*k,0,mp);const c2=[s,1,0,2].find(x=>at(g,l2,x));if(c2!==undefined){g.sel={l:l2,s:c2};return;}}}
function camRight(g){return {x:Math.cos(g.ang),z:-Math.sin(g.ang)};}
function navSlot(g,d){const l=g.sel.l,ax=l%2?'z':'x',dv=ax==='x'?{x:0,z:1}:{x:1,z:0},r=camRight(g);let dot=dv.x*r.x+dv.z*r.z;
  if(Math.abs(dot)<.3){const f={x:Math.sin(g.ang),z:Math.cos(g.ang)};dot=-(dv.x*f.x+dv.z*f.z);}
  const step=(dot>=0?1:-1)*d;for(let s=g.sel.s+step;s>=0&&s<=2;s+=step)if(at(g,l,s)){g.sel.s=s;snd('tick');return;}}
function navLev(g,d){const mp=maxPick(g);for(let l=g.sel.l+d;l>=0&&l<=mp;l+=d){const c=[g.sel.s,1,0,2].find(x=>at(g,l,x));if(c!==undefined){g.sel={l,s:c};snd('tick');return;}}}
function pullDir(g,bk){const a=bk.ax==='x'?{x:1,z:0}:{x:0,z:1},c={x:Math.sin(g.ang),z:Math.cos(g.ang)},d=a.x*c.x+a.z*c.z;return Math.abs(d)<.2?1:(d>0?1:-1);}
function startPull(g){const bk=at(g,g.sel.l,g.sel.s);if(!bk)return;
  g.blocks.forEach(o=>{if(o.alive&&Math.abs(o.l-bk.l)<=1)o.b.wakeUp();});bk.b.material=bk.slip;
  const sg=pullDir(g,bk);g.pull={bk,sg,d:0,tgt:0,p0:{x:bk.b.position.x,y:bk.b.position.y,z:bk.b.position.z},rate:0,lastT:0,q0:bk.b.quaternion.clone()};g.st='pull';}
function stepPull(g,dt,want){const P=g.pull,bk=P.bk,b=bk.b;
  const prev=P.tgt;P.tgt=Math.max(P.tgt,want);const r=(P.tgt-prev)/dt;P.rate=P.rate*.85+r*.15;
  if(P.rate>7.5&&g.t-(P.shT||0)>.35){P.shT=g.t;snd('shake');float(g,'DEVAGAR! A TORRE TREMEU!','#FF8A3D');
    g.blocks.forEach(o=>{if(!o.alive||o===bk||Math.abs(o.l-bk.l)>3)return;o.b.wakeUp();o.b.applyImpulse(new CANNON.Vec3((Math.random()-.5)*1.6,0,(Math.random()-.5)*1.6));});}
  const nd=Math.min(P.tgt,P.d+PULLV*dt),v=(nd-P.d)/dt;P.d=nd;
  const vx=bk.ax==='x'?P.sg*v:0,vz=bk.ax==='z'?P.sg*v:0;b.velocity.set(vx,0,vz);b.angularVelocity.set(0,0,0);
  b.position.y=P.p0.y;if(bk.ax==='x')b.position.z=P.p0.z;else b.position.x=P.p0.x;b.quaternion.copy(P.q0);
  if(v>.2&&g.t-(P.scT||0)>.12){P.scT=g.t;snd('scrape');}
  if(P.d>=BL*.95)finishPull(g);}
function finishPull(g){const bk=g.pull.bk,p=cur(g);const B=bk.b;B.collisionFilterGroup=0;B.collisionFilterMask=0;B.position.set(0,-100,0);B.velocity.set(0,0,0);B.sleep();bk.alive=0;R3.scene.remove(bk.m);g.pull=null;p.pulled++;
  // vai pro topo
  let t=topLev(g),n=countLev(g,t);if(n>=3){t++;n=0;}const s=[0,1,2].find(x=>!at(g,t,x))??1;
  let top=-1;g.blocks.forEach(o=>{if(o.alive&&o.l===t-1)top=Math.max(top,o.b.position.y);});const nb=addBlock(g,t,s,false,top+BH);nb.b.material=g.wood;snd('place');g.st='settle';g.settle=1.6;float(g,'+1 PEÇA PRO '+p.name.toUpperCase(),p.col);}
function fallen(g){return g.blocks.some(bk=>{if(!bk.alive||(g.pull&&g.pull.bk===bk))return false;const b=bk.b,q=b.quaternion;
  const upY=1-2*(q.x*q.x+q.z*q.z);return b.position.y<bk.y0-1||upY<.55;});}
function botPick(g){const mp=maxPick(g),opts=[];
  for(let l=0;l<=mp;l++){const has=[0,1,2].map(s=>!!at(g,l,s)),n=has.filter(Boolean).length;
    [0,1,2].forEach(s=>{if(!has[s])return;let sc=Math.random()*2;
      if(n===3)sc+=s===1?6:4;else if(n===2){if(s===1)sc-=20;else sc+=has[1]?3:-20;}else sc-=40;opts.push({l,s,sc:sc+l*.1});});}
  opts.sort((a,b)=>b.sc-a.sc);return opts[0];}

function step(g,dt,inputs){
  if(g.ph!=='play'&&g.ph!=='fall')return;
  g.t+=dt;g.msgT=Math.max(0,g.msgT-dt);g.ang+=(g.angT-g.ang)*Math.min(1,dt*6);
  const p=cur(g);let inp={jx:0,jy:0,rot:0,slide:null};
  if(!p.bot){const c=inputs[p.id],j=c&&Array.isArray(c.j)?c.j:[0,0],b=c&&Array.isArray(c.b)?c.b:[],gv=(k,f)=>Array.isArray(b[k])?(b[k][f]|0):0;
    const now={sl:gv(0,2),r1:gv(1,0),r2:gv(2,0)},lp=g.lp[p.id];g.lp[p.id]=now;
    if(lp){inp.rot=(now.r1-lp.r1)-(now.r2-lp.r2);inp.slide=(now.sl-(g.slBase??now.sl));}else g.slBase=now.sl;
    inp.jx=clamp((+j[0]||0)/100,-1,1);inp.jy=clamp((+j[1]||0)/100,-1,1);}
  if(g.ph==='fall'){phys(g);g.fallT-=dt;if(g.fallT<=0)g.ph='end';return;}
  if(inp.rot)g.angT+=inp.rot*Math.PI/4;
  if(g.st==='pick'){
    g.tT-=dt;
    if(p.bot){g.bot.t-=dt;if(g.bot.t<=0){const o=botPick(g);if(o){g.sel={l:o.l,s:o.s};startPull(g);g.bot.v=1.3+Math.random()*1.2;g.bot.jerk=Math.random()<.18;}}}
    else{g.navT-=dt;if(g.navT<=0){if(inp.jy<-.55){navLev(g,1);g.navT=.22;}else if(inp.jy>.55){navLev(g,-1);g.navT=.22;}else if(inp.jx>.55){navSlot(g,1);g.navT=.22;}else if(inp.jx<-.55){navSlot(g,-1);g.navT=.22;}}
      if(Math.abs(inp.jx)<.3&&Math.abs(inp.jy)<.3)g.navT=0;
      if(inp.slide!=null&&inp.slide>6){g.slBase=g.slBase;startPull(g);}}
    if(g.st==='pick'&&g.tT<=0){float(g,'TEMPO! PASSOU A VEZ','#FF5A5A');nextTurn(g);}
  }else if(g.st==='pull'){
    let want;if(p.bot){g.bot.d=(g.bot.d||0)+dt*(g.bot.jerk&&g.pull.d>1?9:g.bot.v);want=g.bot.d;}else want=Math.max(0,inp.slide)/PXU;
    stepPull(g,dt,want);if(p.bot&&g.st!=='pull')g.bot.d=0;
  }else if(g.st==='settle'){g.settle-=dt;if(g.settle<=0){g.blocks.forEach(o=>{if(o.alive&&o.b.velocity.length()<.05)o.b.sleep();});if(!fallen(g))nextTurn(g);}}
  phys(g);
  if(fallen(g)){g.ph='fall';g.fallT=3.2;p.lost=1;g.loser=g.turn;g.st='fall';g.pull=null;
    g.W.bodies.forEach(b=>b.wakeUp());snd('fall');float(g,'A TORRE CAIU! '+p.name.toUpperCase()+' DERRUBOU!','#FF5A5A');if(typeof narrate==='function')narrate('Caiu! '+p.name+' derrubou a torre!');}
}
function rank(g){return g.players.slice().sort((a,b)=>(a.lost-b.lost)||(b.pulled-a.pulled)).map(p=>Object.assign(p,{score:p.pulled}));}

function render(g,dt,names){
  if(!R3||!g.W)return drawWait(g);R3.last=performance.now();
  const W=SW,H=SH;if(R3.w!==W||R3.h!==H){R3.w=W;R3.h=H;R3.renderer.setPixelRatio(Math.min(2,DPR));R3.renderer.setSize(W,H,false);R3.cv.style.width=W+'px';R3.cv.style.height=H+'px';R3.cam.aspect=W/H;R3.cam.updateProjectionMatrix();
    R3.hud.width=W*DPR;R3.hud.height=H*DPR;R3.hud.style.width=W+'px';R3.hud.style.height=H+'px';}
  const selB=g.st==='pick'?at(g,g.sel.l,g.sel.s):(g.pull?g.pull.bk:null),pulse=.5+.5*Math.sin(performance.now()/160);
  g.blocks.forEach(bk=>{if(!bk.alive)return;bk.m.position.copy(bk.b.position);bk.m.quaternion.copy(bk.b.quaternion);
    bk.m.material.emissive.setHex(bk===selB?(g.st==='pull'?0x7a3a00:0x6a4a00):0);bk.m.material.emissiveIntensity=bk===selB?(.6+pulse*.6):0;});
  const top=Math.max(0,topLev(g)),fy=g.ph==='fall'?lvY(top)*.4:lvY(g.st==='pick'||g.st==='pull'?g.sel.l:top);
  const ly=(R3.ly??fy)+(fy-(R3.ly??fy))*Math.min(1,dt*4);R3.ly=ly;const rad=g.ph==='fall'?26:19,h=ly+5;
  R3.cam.position.set(Math.sin(g.ang)*rad,h,Math.cos(g.ang)*rad);R3.cam.lookAt(0,ly+.5,0);
  R3.renderer.render(R3.scene,R3.cam);
  // HUD
  const x=R3.hud.getContext('2d');x.setTransform(DPR,0,0,DPR,0,0);x.clearRect(0,0,W,H);x.textBaseline='middle';
  const p=cur(g),nm=id=>(names&&names[id])||null,pn=pl=>(nm(pl.id)||pl.name).slice(0,12);
  x.textAlign='center';x.fillStyle='rgba(0,0,0,.6)';x.fillRect(W/2-190,8,380,44);x.font='22px Bungee, Inter';x.fillStyle=p.col;
  x.fillText(g.ph==='fall'?'💥 '+pn(p)+' DERRUBOU!':'VEZ DE '+pn(p).toUpperCase(),W/2,24);
  x.font='800 13px Inter';x.fillStyle='#fff';x.fillText(g.st==='pick'?'⏱ '+Math.max(0,Math.ceil(g.tT))+'s':g.st==='pull'?'puxando…':g.st==='settle'?'segura a respiração…':'',W/2,43);
  x.textAlign='left';x.font='800 14px Inter';
  g.players.forEach((q,i)=>{const y=60+i*24;x.fillStyle='rgba(0,0,0,.5)';x.fillRect(10,y,200,22);x.fillStyle=q.col;x.fillText((i===g.turn?'▶ ':'')+pn(q),18,y+11);
    x.fillStyle='#fff';x.textAlign='right';x.fillText(q.lost?'💥':q.pulled+' 🧱',202,y+11);x.textAlign='left';});
  if(g.pull){const f=clamp(g.pull.d/(BL*.95),0,1),bw=260;x.fillStyle='rgba(0,0,0,.55)';x.fillRect(W/2-bw/2-4,H-58,bw+8,22);x.fillStyle=g.pull.rate>7.5?'#FF5A5A':'#FFD43B';x.fillRect(W/2-bw/2,H-54,bw*f,14);}
  x.textAlign='center';x.font='800 14px Inter';x.fillStyle='rgba(255,255,255,.85)';
  if(g.st==='pick'&&!p.bot)x.fillText('Joystick escolhe a peça · ⟲ ⟳ giram a mesa · arraste PUXAR pra baixo, devagar!',W/2,H-24);
  if(g.msgT>0){x.globalAlpha=clamp(g.msgT/.5,0,1);x.font='30px Bungee, Inter';x.lineWidth=7;x.strokeStyle='rgba(0,0,0,.6)';x.lineJoin='round';x.strokeText(g.msg,W/2,H*.2);x.fillStyle=g.msgC;x.fillText(g.msg,W/2,H*.2);x.globalAlpha=1;}
}
function drawWait(g){ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1c2a3a';ctx.fillRect(0,0,SW,SH);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='26px Bungee, Inter';ctx.fillText(g.ph==='err'?'😕 '+g.msg:'Montando a torre…',SW/2,SH/2);}
function cx(g){const pl={},p=cur(g);
  g.players.forEach((q,i)=>{if(q.bot)return;pl[q.id]={l:g.ph!=='play'?(q.lost?'💥 derrubou!':'🧱 '+q.pulled):(i===g.turn?'🧱 SUA VEZ! puxe devagar':'⏳ vez de '+p.name),c:q.col};});
  return{ph:g.ph==='end'?'end':g.ph==='load'||g.ph==='err'?'play':'play',pl,sc:g.ph==='end'||g.ph==='fall'?'💥 '+p.name+' derrubou':'Vez de '+p.name};}
window.Torre={load,create,step,render,rank,cx,BTNS:[{l:'PUXAR',t:'slide',c:'#FFD43B'},{l:'⟲',c:'#7FE3FF'},{l:'⟳',c:'#7FE3FF'}]};
})();
