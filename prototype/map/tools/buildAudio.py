"""The app's audio files and their manifest (AUDIO, docs/specifications/audio.md).

Music and the three quiet loops are encoded from their sources at the levels in the spec; the sounds are copied as they were
approved on the board. Every row says where a file comes from; src/audio.test.ts fails when one is missing or a file changed.

Run: python3 tools/buildAudio.py <folder with the music sources> <folder with the approved sounds>   (needs ffmpeg)
"""
import hashlib, json, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/audio"
OGA = "https://opengameart.org/content/"
OWN = dict(author="Wayborn", licence="Own work", source="design/sound-and-motion/make_sounds.py", changes="Made for Wayborn")

def oga(page, author, changes="Volume changed"): return dict(source=OGA + page, author=author, licence="CC0", changes=changes)

# name: (source file, title, LUFS, kbit/s, seconds kept, credit)
MUSIC = {
    "map-snes": ("map-snes.wav", "SNES RPG Overworld", -23, 96, None, oga("snes-rpg-overworld", "Emma_MA")),
    "camp-hush": ("camp-hush.wav", "Hush Hamlet", -25, 96, 134.4, oga("10-more-chiptune-tracks-another-bag-of-chips", "Zane Little Music", "Volume changed, end trimmed")),
    "shop-welcome": ("shop-welcome.ogg", "Welcome to the Item Shop", -23, 96, 125.4, oga("welcome-to-the-item-shop", "congusbongus", "Volume changed, cut after two rounds")),
    "frontier-upright": ("frontier-upright.mp3", "Up and Right", -23, 96, None, oga("up-and-right", "ansimuz")),
    "guild-hometown": ("guild-hometown.ogg", "Home Town", -23, 96, None, oga("jrpg-pack-2-towns", "Juhani Junkala")),
    "tent-friends": ("tent-friends.ogg", "Childhood Friends", -23, 96, None, oga("jrpg-pack-4-calm", "Juhani Junkala")),
    "amb-campfire": ("amb-campfire.mp3", "Campfire", -31, 64, None, OWN),
    "road-night": ("road-night.mp3", "Night", -31, 64, None, OWN),
    "road-morning": ("road-morning.mp3", "Morning", -30, 64, None, OWN),
}
RENAMED = {"voice-trader-soft": "voice-softer"}
MADE = ["start", "gps-found", "pause", "resume", "loop-closed", "finish", "fog-lifts", "unicorn-goes", "shutter-up", "voice-trader-soft", "try-on", "buy", "wear-it",
        "not-now", "note-unpinned", "goal-stamped", "coins-collected", "level-up", "road-steps", "league-up", "league-down", "voice-unicorn"]
GIANT = dict(source="design/sound-and-motion/PICKS.md#the-stone-giant", author="rsellick, Throndronis, themightyglider, IDLauncher, magnuswaker, SoundCollectah, Spring Spring, mieki256, StarNinjas, rubberduck",
             licence="CC0", changes="Cut, mixed and placed by make_giant_sounds.py")
TENT = dict(source="design/sound-and-motion/PICKS.md#the-tent-customize", author="Kenney, kevinkace, vintage2005, Abir19", licence="CC0", changes="Cut and mixed by make_tent_sounds.py")
SOUNDS = {**{name: OWN for name in MADE}, "unicorn-back": oga("chimey-ui-sounds", "MouseBYTE", "Volume changed, renamed from Load"),
          **{f"giant-{n}": GIANT for n in ("wakes", "passes", "breaks", "lifts", "first")},
          **{n: TENT for n in ("tent-opens", "wear-hat", "wear-outfit", "wear-pack", "new-body", "new-hair", "new-color", "new-backdrop", "pet-joins")}}
RENAMED["unicorn-back"] = "lib-unicorn-back"

def ff(*args): return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *map(str, args)], capture_output=True, text=True, check=True).stderr
def loudness(path, keep): return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", ff(*(["-t", keep] if keep else []), "-i", path, "-af", "ebur128", "-f", "null", "-"))[-1])
def seconds(path): return round(float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True).stdout), 3)

def encode(item):
    name, (source, _, target, rate, keep, _) = item
    path = Path(sys.argv[1]) / source
    gain = target - loudness(path, keep)
    ff("-y", *(["-t", keep] if keep else []), "-i", path, "-map", "0:a", "-map_metadata", "-1", "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=0", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", f"{rate}k", OUT / f"{name}.mp3")
    print(f"{name:18s}{loudness(OUT / f'{name}.mp3', None):7.1f} LUFS")

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor() as pool: list(pool.map(encode, MUSIC.items()))
    for name in SOUNDS: shutil.copyfile(Path(sys.argv[2]) / f"{RENAMED.get(name, name)}.mp3", OUT / f"{name}.mp3")
    row = lambda name, kind, title, credit: dict(file=f"{name}.mp3", kind=kind, title=title, **credit, seconds=seconds(OUT / f"{name}.mp3"), sha256=hashlib.sha256((OUT / f"{name}.mp3").read_bytes()).hexdigest())
    rows = [row(n, "music", m[1], m[5]) for n, m in MUSIC.items()] + [row(n, "sound", n, credit) for n, credit in SOUNDS.items()]
    (OUT / "manifest.json").write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n")
    print(len(rows), "files,", round(sum(f.stat().st_size for f in OUT.glob("*.mp3")) / 1e6, 2), "MB")
