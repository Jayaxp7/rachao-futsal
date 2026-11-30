# uso: python3 biblio.py <pasta_extraida_do_pack> <repo>/biblioteca
import sys,os,shutil,re,glob,json
from PIL import Image,ImageDraw
src,dst=sys.argv[1],sys.argv[2];name=os.path.basename(src.rstrip('/'));out=os.path.join(dst,name);os.makedirs(out,exist_ok=True)
info={'pack':name,'sheets':[]}
# tamanho do tile: pelos Tiles/ individuais, senão 16
tl=sorted(glob.glob(src+'/Tiles/**/*.png',recursive=True));tw=th=16
if tl:
  w,h=Image.open(tl[0]).size;tw,th=w,h
for f in sorted(glob.glob(src+'/Tilemap/*_packed.png'))+sorted(glob.glob(src+'/Spritesheet/*.png'))+sorted(glob.glob(src+'/Tilesheet/*.png')):
  b=os.path.basename(f).replace('_packed','');shutil.copy(f,os.path.join(out,b))
  tw0,th0=tw,th;key=re.sub(r'^tilemap-?','',b[:-4]).capitalize() or 'Tiles'
  cands=glob.glob(src+'/Tilesheet*('+key+')*.txt')+glob.glob(src+'/Tilesheet*.txt')
  for t in cands:
    m=re.search(r'Tile size\D*(\d+)px\D*(\d+)px',open(t,errors='ignore').read())
    if m:tw0,th0=int(m.group(1)),int(m.group(2));break
  im=Image.open(f).convert('RGBA');tw,th=tw0,th0;cols,rows=im.width//tw,im.height//th
  info['sheets'].append({'file':b,'tile':[tw,th],'cols':cols,'rows':rows})
  # catálogo numerado (x4)
  S=4;cat=Image.new('RGBA',(cols*tw*S,rows*th*S),(40,44,52,255));big=im.resize((im.width*S,im.height*S),Image.NEAREST);cat.alpha_composite(big)
  d=ImageDraw.Draw(cat)
  for r in range(rows):
    for c in range(cols):
      i=r*cols+c;x,y=c*tw*S,r*th*S;d.rectangle([x,y,x+tw*S-1,y+th*S-1],outline=(255,255,255,60))
      d.rectangle([x+1,y+1,x+1+7*len(str(i)),y+11],fill=(0,0,0,170));d.text((x+2,y),str(i),fill=(255,230,80,255))
  cat.save(os.path.join(out,'_catalogo_'+b))
for p in ['Preview.png','License.txt']:
  if os.path.exists(os.path.join(src,p)):shutil.copy(os.path.join(src,p),os.path.join(out,p))
json.dump(info,open(os.path.join(out,'info.json'),'w'),indent=1)
print(name,[ (s['file'],s['tile'],s['cols'],s['rows']) for s in info['sheets']])
