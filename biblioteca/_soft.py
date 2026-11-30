# gera <sheet>_soft.png: troca o contorno escuro (63,38,49) por um tom mais escuro da cor vizinha (sem borda preta)
import sys;from PIL import Image
OL=(63,38,49)
def soft(path,t):
  A=Image.open(path).convert('RGBA');W,H=A.size;src=A.copy().load();px=A.load()
  isol=lambda c:c[3]>0 and abs(c[0]-OL[0])+abs(c[1]-OL[1])+abs(c[2]-OL[2])<40
  for y in range(H):
    for x in range(W):
      if not isol(src[x,y]):continue
      nb=[src[x+dx,y+dy] for dx,dy in((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)) if 0<=x+dx<W and 0<=y+dy<H and (x+dx)//t==x//t and (y+dy)//t==y//t]
      nb=[c for c in nb if c[3]>0 and not isol(c)]
      if not nb: px[x,y]=(0,0,0,0);continue
      n=len(nb);px[x,y]=(int(sum(c[0] for c in nb)/n*.62),int(sum(c[1] for c in nb)/n*.62),int(sum(c[2] for c in nb)/n*.62),255)
  A.save(path[:-4]+'_soft.png')
soft(sys.argv[1],int(sys.argv[2]))
