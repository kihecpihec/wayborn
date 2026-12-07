import json
from PIL import Image
W, H = 21, 26
PAL = {
 '.': None,
 'O': (33,20,22), 'g': (241,181,51), 'G': (152,105,29), 'c': (236,223,205), 'q': (255,229,140),
 'h': (46,41,54), 'H': (84,76,104), 's': (255,183,138), 'k': (190,129,96), 'e': (50,30,26),
 'w': (253,253,253), 'r': (145,82,57),
 'n': (50,50,94), 'N': (25,25,51), 'm': (88,96,160),
 'v': (82,142,79), 'V': (48,96,60), 'F': (30,62,42), 'L': (112,200,140),
 't': (193,159,104), 'T': (150,116,63), 'y': (236,206,130), 'Y': (192,150,78),
 'b': (89,55,49), 'B': (140,86,56), 'D': (70,44,40),
 'x': (204,92,54), 'X': (138,56,40), 'z': (244,237,225),
 'a': (127,162,214), 'A': (78,112,170), 'i': (205,220,238), 'd': (60,48,40),
}
IDX = {0:'O',1:'g',2:'c',3:'G',4:'h',5:'s',6:'w',7:'e',8:'r',9:'n',10:'v',11:'N',12:'k',13:'N',14:'z',15:'k',16:'k',17:'t',18:'T',19:'b'}
_G = json.load(open('/tmp/cos/grid.json'))['grid']

def base():
    out = []
    for j in range(H):
        out.append([('.' if (i >= 20 or _G[j][i] < 0) else IDX[_G[j][i]]) for i in range(W)])
    return out

def c21(s):
    assert len(s) % 2 == 1, s
    return list(s.center(W, '.'))

def hat(*rows):
    r = [list('.' * W) for _ in range(9)]
    start = 9 - len(rows)
    for k, s in enumerate(rows):
        r[start + k] = c21(s)
    return r

HATS = {
 'gold-cap': None,
 'straw-hat': hat('OOOOOOO', 'OyyyyyyyO', 'OyyqyyyyyyO', 'OyyyyyyyyyO', 'OTTTTTTTTTO', 'OO'+'y'*15+'OO', 'O'+'Y'+'y'*6+'Y'*7+'y'*4+'Y'+'O'),
 'star-beanie': hat('OOO', 'OgqgO', 'OgGgGgO', 'OOOOOOOOO', 'OaiaaaaaaaO', 'OaaAaaAaaAaaO', 'OaaAaaAaaAaaAaO', 'OiAiAiAiAiAiAiO', 'OOAiAiAiAiAiAOO'),
 'ranger-hat': hat('OOOOO', 'OVvvvvvVO', 'OvvLvvvvvvO', 'OvvvvvvvvvO', 'OgggqgggggO', 'OOOVVVVVVVVVVVOOO', 'OVvvv'+'V'*9+'vvvVO'),
 'goggle-cap': hat('OOOOOOO', 'OBBBBBBBO', 'OBBqBBBBBBO', 'OBBBBBBBBBBBO', 'OBBBBBBBBBBBBBO', 'OdGiiGdddGiiGdO', 'OOGGGOOOOOGGGOO'),
}
HATS['gold-cap'] = [row[:] for row in base()[:9]]

HAIR = [list('.' * W) for _ in range(9)]
for k, s in {4: 'OOOOO', 5: 'OOhhhhhOO', 6: 'OhhHHHhhhhO', 7: 'OhhhhhhhhhhhO', 8: 'OOhhhhHhhhhhhOO'}.items():
    HAIR[k] = c21(s)
HATS['none'] = HAIR


def recolor(rows, m):
    return [[m.get(ch, ch) for ch in r] for r in rows]

def torso_from_base(strap_to='n'):
    b = base()
    t = {}
    for j in range(15, 21):
        t[j] = [ch for ch in b[j]]
        t[j] = [(strap_to if ch == 'v' else ch) for ch in t[j]]
    return t

def apply(grid, pix):
    for (j, i, ch) in pix:
        if 0 <= j < H and 0 <= i < W:
            grid[j][i] = ch

OUTFITS = {}
TPL = {
 15: 'OMMMsssMMMO',
 16: 'OMMDDkDDMMO',
 17: 'OMMMMDSDMMMMO',
 18: 'OMMMMDSDMMMMO',
 19: 'OskDDMSMDDksO',
 20: 'OskDMDDDMDksO',
}
def flat(M, D, S):
    t = {}
    for j, s_ in TPL.items():
        row = s_.replace('M', M).replace('D', D).replace('S', S)
        t[j] = list(row.center(W, '.')) if len(row) % 2 == 1 else list(row.center(W, '.'))
    return t
def outfit(name, t, extra=()):
    OUTFITS[name] = (t, list(extra), False)
OUTFITS['trail-jacket'] = (torso_from_base(), [], False)
outfit('ranger-coat', flat('V', 'F', 'c'), [(15, 8, 't'), (15, 12, 't'), (15, 6, 'g'), (15, 14, 'g'), (18, 9, 'g'), (18, 11, 'g'), (19, 7, 'F'), (19, 13, 'F')])
outfit('rain-slicker', flat('g', 'G', 'N'), [(15, 8, 'G'), (15, 12, 'G'), (18, 6, 'q'), (18, 7, 'q'), (18, 13, 'q'), (18, 14, 'q'), (17, 6, 'q'), (17, 14, 'q')])
outfit('star-coat', flat('a', 'A', 'z'), [(15, 6, 'g'), (15, 14, 'g'), (18, 9, 'g'), (18, 11, 'g'), (17, 6, 'w'), (19, 14, 'w')])
OUTFITS['rust-poncho'] = (None, [], True)

PONCHO = {
 15: '.....OxxxkkkxxxO.....',
 16: '....OxxxXxkxXxxxO....',
 17: '...OxxzxxXkXxxzxxO...',
 18: '...OxXxxXxkxXxxXxO...',
 19: '...OxzXzxzXzxzXzxO...',
 20: '...OXzXzXzXzXzXzXO...',
}

def poncho_rows():
    return {j: list(s) for j, s in PONCHO.items()}

PACKS = {
 'daypack': dict(front=[(j, 7, 'v') for j in range(15, 19)] + [(j, 13, 'v') for j in range(15, 19)], back=[]),
}
def left_right(pix):
    out = list(pix)
    for (j, i, ch) in pix:
        out.append((j, 20 - i, ch))
    return out
roll_left = [(12,1,'O'),(12,2,'O'),(13,0,'O'),(13,1,'x'),(13,2,'c'),(13,3,'O'),
             (14,0,'O'),(14,1,'x'),(14,2,'X'),(14,3,'x'),(14,4,'O'),
             (15,0,'O'),(15,1,'X'),(15,2,'X'),(15,3,'X'),(15,4,'O'),(16,1,'O'),(16,2,'O'),(16,3,'O'),(16,4,'O')]
PACKS['bedroll'] = dict(
    front=[(j, 7, 'B') for j in range(15, 19)] + [(j, 13, 'B') for j in range(15, 19)] + [(17, 7, 'g'), (17, 13, 'g')],
    back=left_right(roll_left))
tube = [(7,17,'O'),(7,18,'O'),(7,19,'O'),(8,17,'O'),(8,18,'g'),(8,19,'O')]
for j in range(9, 16):
    ch = 'g' if j in (10, 13) else 'a'
    tube += [(j,17,'O'),(j,18,ch),(j,19,'O')]
tube += [(16,17,'O'),(16,18,'O'),(16,19,'O'),(9,18,'i'),(11,18,'i'),(15,16,'B'),(16,16,'B')]
PACKS['map-tube'] = dict(front=[(j, 7, 'B') for j in range(15, 19)] + [(j, 13, 'B') for j in range(15, 19)] + [(17, 7, 'g'), (17, 13, 'g')], back=tube)
lantern = [(16,1,'O'),(16,2,'O'),(17,0,'O'),(17,1,'G'),(17,2,'G'),(17,3,'O'),
           (18,0,'O'),(18,1,'q'),(18,2,'g'),(18,3,'O'),(19,0,'O'),(19,1,'g'),(19,2,'q'),(19,3,'O'),
           (20,0,'O'),(20,1,'q'),(20,2,'g'),(20,3,'O'),(21,0,'O'),(21,1,'G'),(21,2,'G'),(21,3,'O'),(22,1,'O'),(22,2,'O')]
PACKS['lantern'] = dict(front=[(j, 7, 'm') for j in range(15, 19)] + [(j, 13, 'm') for j in range(15, 19)] + [(17, 7, 'g'), (17, 13, 'g')], back=lantern + [(16, 3, 'O'), (16, 4, 'O')])

def compose(hatn='gold-cap', outfitn='trail-jacket', packn='daypack'):
    g = base()
    for j in range(9):
        g[j] = HATS[hatn][j][:] if j < len(HATS[hatn]) else list('.' * W)
    for j in range(0, 9):
        pass
    t, extra, pon = OUTFITS[outfitn]
    if pon:
        t = poncho_rows()
        for j, row in t.items():
            g[j] = row
    else:
        for j, row in t.items():
            g[j] = row[:]
        apply(g, extra)
    # back parts only where background transparent
    for (j, i, ch) in PACKS[packn]['back']:
        if 0 <= i < W and g[j][i] == '.':
            g[j][i] = ch
    if not pon:
        apply(g, PACKS[packn]['front'])
    else:
        # poncho covers straps; leave strap tops peeking at collar only
        pass
    return g

def render(g, scale=40, bg=None):
    im = Image.new('RGBA', (W * scale, H * scale), (0, 0, 0, 0))
    px = im.load()
    for j in range(H):
        for i in range(W):
            c = PAL.get(g[j][i])
            if c:
                for y in range(scale):
                    for x in range(scale):
                        px[i * scale + x, j * scale + y] = c + (255,)
    return im
