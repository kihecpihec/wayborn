"""Runner and Cyclist sprites in the Walker's style (ENT-05, M2-02).

Same palette (art.py), same 16 px per logical pixel and the Walker's own head, taken from
char-default.png. The canvas is 26x26, so in the square 80 pt slot one logical pixel is the same size
as the Walker's 21x26 sprite there. Run from anywhere: python3 poses.py
"""
import ast, re
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
PAL = ast.literal_eval(re.search(r'PAL = (\{.*?\n\})', (HERE / 'art.py').read_text(), re.S).group(1))
SIZE, SCALE = 26, 16

def walker_head():
    names = {v: k for k, v in PAL.items() if v}
    image = Image.open(OUT / 'char-default.png').convert('RGBA')
    pixels = lambda i, j: image.getpixel((i * SCALE + 8, j * SCALE + 8))
    return [''.join(names[pixels(i, j)[:3]] if pixels(i, j)[3] else '.' for i in range(21)) for j in range(15)]

def stamp(grid, rows, x, y):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                grid[y + j][x + i] = ' ' if ch == '_' else ch

def runner():
    grid = [['.'] * SIZE for _ in range(SIZE)]
    # Arms swing opposite to the legs: the near fist drives up, the far one trails low.
    # One row higher than the Walker (the stride lifts the body), clear of the tile's round corners.
    stamp(grid, [
        '........OnvnsssnvnOOssO...',
        '.......OnnvNNkNNvnnOksO...',
        '......OnnnvnNzNnvnnnOO....',
        '.....OnnOOvNnznNvOOO......',
        '....OssO.ONnNznNNO........',
        '....OskO.ONNnNtNnO........',
        '...OOOO..OtttttttO........',
        '..ObbOOOOOtttTTTttO.......',
        '..ObbttttttTTOOttTO.......',
        '...OOTTTOOOO..OttTO.......',
        '....OOOO......ObbbBO......',
    ], 0, 14)
    stamp(grid, walker_head()[1:], 3, 0)
    return grid

WHEEL = [
    '..HHH..',
    '.H.h.H.',
    'H..h..H',
    'HhhihhH',
    'H..h..H',
    '.H.h.H.',
    '..HHH..',
]

def line(grid, a, b, ch):
    steps = max(abs(b[0] - a[0]), abs(b[1] - a[1]))
    for n in range(steps + 1):
        grid[round(a[1] + (b[1] - a[1]) * n / steps)][round(a[0] + (b[0] - a[0]) * n / steps)] = ch

def helmet(head):
    """The Walker's cap as a vented helmet: same colours and outline, no brim stripes."""
    shell = {
        1: '.......OOOOOOO.......',
        2: '.....OOgggggggOO.....',
        3: '....OgggGgcgGgggO....',
        4: '...OggGgggcgggGggO...',
        5: '...OggGgggcgggGggO...',
        6: '...OgggGggggggGgggO..',
        7: '...OGGGGGGGGGGGGGO...',
        8: '...OOOOOOOOOOOOOOO...',
    }
    head = [shell.get(j, row)[:21].ljust(21, '.') for j, row in enumerate(head)]
    for j in (9, 10, 11, 12, 13):  # chin strap beside the face
        head[j] = head[j][:5] + 'd' + head[j][6:15] + 'd' + head[j][16:]
    return head

def cyclist():
    grid = [['.'] * SIZE for _ in range(SIZE)]
    stamp(grid, WHEEL, 2, 18)
    stamp(grid, WHEEL, 17, 18)
    for a, b in [((5, 21), (12, 22)), ((5, 21), (9, 18)), ((9, 18), (12, 22)), ((9, 19), (18, 19)),
                 ((12, 22), (18, 19))]:
        line(grid, a, b, 'a')
    for a, b in [((19, 17), (20, 21)), ((19, 16), (19, 17))]:
        line(grid, a, b, 'A')
    stamp(grid, ['OOOO', 'OOOO'], 7, 17)  # saddle
    stamp(grid, [
        '.OnvnsssnvnO....',
        '.OnvNNkNnnnnOO..',
        'OnnvnNzNnOOnnsO.',
        'OnNvNznNnO.OOssO',
    ], 8, 14)
    stamp(grid, [  # near leg over the frame, foot on the pedal
        'OtttttOO',
        '.OTTtttO',
        '..OOOTtO',
        '....OtTO',
        '....OttO',
        '....ObbBO',
        '....aOOO',
    ], 8, 18)
    stamp(grid, helmet(walker_head())[1:], 3, 0)
    stamp(grid, ['OddO'], 17, 17)  # handlebar grip under the hand
    return grid

def render(grid, name):
    image = Image.new('RGBA', (SIZE * SCALE, SIZE * SCALE), (0, 0, 0, 0))
    for j, row in enumerate(grid):
        for i, ch in enumerate(row):
            if PAL.get(ch):
                image.paste(PAL[ch] + (255,), (i * SCALE, j * SCALE, (i + 1) * SCALE, (j + 1) * SCALE))
    image.save(OUT / f'{name}.png', optimize=True)

if __name__ == '__main__':
    render(runner(), 'char-run')
    render(cyclist(), 'char-cycle')
