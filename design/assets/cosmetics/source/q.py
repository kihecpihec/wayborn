from grid import *
g=sample()
cl=[]
def find(p):
    for i,c in enumerate(cl):
        if sum(abs(a-b) for a,b in zip(p[:3],c[:3]))<24: return i
    cl.append(p); return len(cl)-1
cnt=collections.Counter()
G=[[(-1 if p[3]<128 else find(p)) for p in r] for r in g]
for r in G:
    for v in r: cnt[v]+=1
sym="0123456789abcdefghijklmnopqrstuvwxyz"
for i,c in enumerate(cl): print(sym[i],c[:3],cnt[i])
print(cols,rows)
for j,r in enumerate(G): print('%2d '%j+''.join(sym[v] if v>=0 else '.' for v in r))
import json; json.dump({'pal':[c[:3] for c in cl],'grid':G},open('grid.json','w'))
