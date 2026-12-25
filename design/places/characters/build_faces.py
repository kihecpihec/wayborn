"""Draws expressions.png: the twelve faces of polish.py on six people. Run from anywhere: python3 build_faces.py (needs Pillow)."""
from PIL import Image, ImageDraw, ImageFont
from polish import HERE, key, load, picture, polished

PEOPLE = [dict(outfit="trail_jacket"), dict(base="feminine", hair="long"), dict(skin="brown", facialHair="beard", hairColour="ink"),
          dict(base="feminine", hair="afro"), dict(skin="peach", detail="glasses"), dict(skin="deep", facialHair="none", hairColour="ink")]
MOODS = ("smile", "laugh", "happy", "wink", "cheeky", "smirk", "calm", "shy", "surprised", "sleepy", "sad", "angry")
K, W, H, LEFT, TOP = 8, 21 * 8, 17 * 8, 190, 24
D = load()
font = ImageFont.truetype(str(next((HERE.parents[2] / "prototype/map/assets").rglob("Signika*Bold*.ttf"))), 30)
out = Image.new("RGB", (LEFT + len(PEOPLE) * (W + 12) + 12, TOP + len(MOODS) * (H + 20)), (49, 32, 45))
draw = ImageDraw.Draw(out)
for r, mood in enumerate(MOODS):
    y = TOP + r * (H + 20)
    draw.text((28, y + H / 2), mood.capitalize(), fill=(255, 244, 230), font=font, anchor="lm")
    for c, look in enumerate(PEOPLE):
        face = picture(*polished(D[key(**look)], mood=mood)).crop((0, 1, 21, 18)).resize((W, H), Image.NEAREST)
        x = LEFT + c * (W + 12)
        draw.rounded_rectangle((x, y, x + W, y + H), 18, fill=(98, 74, 92))
        out.paste(face, (x, y), face)
out.save(HERE / "expressions.png", optimize=True)
