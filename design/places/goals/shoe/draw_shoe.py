"""Draws the shoe for walking goals: the four options and the chosen one (D).

Run from anywhere: python3 design/places/goals/shoe/draw_shoe.py
Writes design/assets/goals/icon-shoe.png, 15 x 15 pixels at 12x like the other goal icons.
"""
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parents[3] / "assets/goals/icon-shoe.png"
P={"#":"#171421","b":"#a5673a","l":"#c98a52","d":"#7a4630","c":"#f6ecd8","r":"#df5b46","R":"#b23c38","g":"#8c8698","w":"#fffaf0","u":"#3f7fd0","U":"#2c5499","y":"#ffcb4a","o":"#e08a1e","s":"#cfd9ea"}
A={
"A":["..#####........",".#ccccc#.......",".#ccccc#.......",".##bbbb##......","..#bbbrcr#.....","..#bbbbb#......","..#bbbrcr#.....","..#bbbbbb#.....","..#lbbbrcr#....",".#dlbbbbbb###..",".#ddbbbbbbbll#.",".#dddbbbbbbbbb#","#wwwwwwwwwwwww#","#g#ggg#ggg#ggg#",".#.###.###.###."],
"B":["...............","...............","..##...........",".#uu#...###....",".#uuu###wwu#...",".#Uuuuuuwuuu#..",".#Uuuyuuuwuuu#.","#yUuyyuuuuuuuu#","#yUyyuyyuuuuww#","#UUyuuuyyuuwww#","#wwwwwwwwwwwww#","#sssswwssswwss#",".#############.","...............","..............."],
"C":["......#####....","......#ccc#....",".###..#ccc#....","#www####bb#....","#wwwwww#brc#...",".##sswww#bb#...","#wwwwwww#rc#...",".##sswww#bbb##.","..#wwww#bbbbb#.","...####bbbbbll#","......#dbbbbbb#","......#########","......#yyyyyyy#","......#########","..............."],
"D":["..######.......",".#rrrrrw#......",".#rrrrwr#......",".#Rrrrrw#......",".#Rwwrwr#......",".#Rwywrrw#.....",".#Rwwrwrr#.....",".#Rrrrrrw##....",".#RRrrrrrrw###.","#RRRrrrrrrwwww#","#wwwwwwwwwwwww#","#rrrrrrrrrrrrr#","#wwwwwwwwwwwww#",".#############.","..............."],
}
def icon(k):
    im=Image.new("RGBA",(15,15))
    assert len(A[k])==15,k
    for y,row in enumerate(A[k]):
        assert len(row)==15,(k,y,len(row))
        for x,ch in enumerate(row):
            if ch!=".": im.putpixel((x,y),tuple(bytes.fromhex(P[ch][1:]))+(255,))
    return im

icon("D").resize((180, 180), Image.Resampling.NEAREST).save(OUT)
