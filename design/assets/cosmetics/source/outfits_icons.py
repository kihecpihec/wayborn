from build import save_grid, OUT
COAT=['..OOO.....OOO..','.OMMMO...OMMMO.','OMMMMMOOOMMMMMO','OMMMMMDSDMMMMMO','OMMMMMDSDMMMMMO','OMMDMMDSDMMDMMO','OMMMMMDSDMMMMMO','OCCCCMDSDMCCCCO','OOOOOMDSDMOOOOO','OMMMDSDMMMO','OMMMDSDMMMO','OOOOOOOOOOO']
COAT=[r.center(15,'.') for r in COAT]
def coat(M,D,S,over=()):
    g=[[{'M':M,'D':D,'S':S,'C':D}.get(c,c) for c in r] for r in COAT]
    for j,i,ch in over: g[j][i]=ch
    return g
def sym(o):
    out=list(o)
    for j,i,ch in o: out.append((j,14-i,ch))
    return out
ic={}
ic['trail-jacket']=coat('n','N','z',sym([(5,2,'N'),(9,2,'N')]))
ic['ranger-coat']=coat('V','F','c',sym([(2,2,'g'),(2,3,'g'),(5,3,'T'),(5,2,'T')])+[(5,7,'g'),(7,7,'g')])
ic['rain-slicker']=coat('g','G','N',sym([(6,1,'q'),(6,2,'q'),(6,3,'q'),(6,4,'q'),(6,5,'q')])+[(1,7,'G')])
ic['star-coat']=coat('a','A','z',sym([(2,2,'g'),(2,3,'g'),(5,4,'w')])+[(5,7,'g'),(7,7,'g')])
PON=['.....OOOOO.....','...OOXXkXXOO...','..OxxxXkXxxxO..','.OxxxxXXXxxxxO.','.OxzxxxxxxxzxO.','OxxxxzxxxzxxxxO','OxzxxxxxxxxxzxO','OXzXzXzXzXzXzXO','OOOOOOOOOOOOOOO']
ic['rust-poncho']=[list(r) for r in PON]
for n,g in ic.items(): save_grid(g,f'outfit-{n}',12)
