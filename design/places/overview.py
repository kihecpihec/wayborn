"""Join a place's review exports into its overview.png: python3 design/places/overview.py goals"""
import subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROWS = {
    "map": [("Before an adventure", 1, 4), ("On an adventure", 5, 11), ("When something is in the way", 12, 18), ("Sending your adventure", 19, 26), ("The unicorn’s trip", 27, 29)],
    "goals": [("The board", 1, 11), ("One note, collecting and history", 12, 19), ("Mastery and Trials", 20, 24)],
    "profile": [("Your camp", 1, 8), ("Level, records and achievements", 9, 15), ("Your tent, chest and unicorn", 16, 24), ("No guild, and naming the unicorn", 25, 27), ("Shop on the Profile", 28, 28), ("Pick what is on your shelf", 29, 34)],
    "activity": [("Your journal", 1, 10), ("Friends", 11, 18), ("Inbox and other players’ camps", 19, 26)],
    "guild": [("Your hall", 1, 6), ("Members, territory and options", 7, 14), ("Finding a guild", 15, 20), ("At the door, and your own guild", 21, 28)],
    "frontier": [("Standings", 1, 10), ("The round", 11, 20), ("The leagues", 21, 32), ("Seasons, areas and rules", 33, 40), ("A season starts, in the morning", 41, 42)],
    "shop": [("At the stall", 1, 10), ("When something is in the way", 11, 20), ("Coins", 21, 24), ("Gear you earn", 25, 27)],
    "onboarding": [("The road into the world", 1, 6), ("Signing in with email", 7, 14), ("Other states", 15, 22)],
}
W, H, G, COLS = 234, 506, 22, 8
place = sys.argv[1]
folder = Path(__file__).parent / place
face = subprocess.run(["fc-match", "-f", "%{file}", "Inter:bold"], capture_output=True, text=True).stdout
font = ImageFont.truetype(face, 30)
rows = [(title, range(a, b + 1)) for title, a, b in ROWS[place]]
lines = sum(-(-len(r) // COLS) for _, r in rows)
out = Image.new("RGB", (COLS * (W + G) + G, lines * (H + G) + len(rows) * 64 + G), (42, 26, 30))
draw, y = ImageDraw.Draw(out), G
for title, keys in rows:
    draw.text((G, y + 8), title, font=font, fill=(249, 250, 255))
    y += 64
    for i, key in enumerate(keys):
        if i and i % COLS == 0:
            y += H + G
        shot = Image.open(folder / f"review/{key:02d}.png").convert("RGBA")
        shot = shot.resize((W, round(shot.height * W / shot.width)), Image.LANCZOS)
        out.paste(shot, (G + (i % COLS) * (W + G), y), shot)
    y += H + G
out.save(folder / "overview.png", optimize=True)
