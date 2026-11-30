// Biblioteca de sprites compartilhada (Kenney CC0) — SPR.draw(ctx,'folha',n,x,y,escala,flip)
window.SPR=(function(){const S={},B='biblioteca/';
  function sheet(k,f,t,cols){const im=new Image();im.src=B+f;S[k]={im,t,cols};}
  sheet('town','tiny-town/tilemap_soft.png',16,12);sheet('battle','tiny-battle/tilemap_soft.png',16,18);
  sheet('dung','tiny-dungeon/tilemap_soft.png',16,12);sheet('plat','pixel-platformer/tilemap.png',18,20);
  sheet('platc','pixel-platformer/tilemap-characters.png',24,9);sheet('platbg','pixel-platformer/tilemap-backgrounds.png',24,8);
  const ok=k=>{const s=S[k];return !!(s&&s.im.complete&&s.im.naturalWidth);};
  function draw(c,k,n,x,y,sc,flip,ax,ay){const s=S[k];if(!ok(k))return;const t=s.t,sx=(n%s.cols)*t,sy=Math.floor(n/s.cols)*t,w=t*sc;
    c.save();c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.imageSmoothingEnabled=false;
    c.drawImage(s.im,sx,sy,t,t,-w*(ax==null?.5:ax),-w*(ay==null?.5:ay),w,w);c.restore();}
  return{S,ok,all:()=>Object.keys(S).every(ok),draw};})();
