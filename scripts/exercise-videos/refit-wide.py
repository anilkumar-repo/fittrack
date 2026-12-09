# Refit wide exercise clips (2026-12-09). convert.swift cuts the centre 1080×1080 square out of each 1920×1080 source, which
# chops the head or feet off moves that lie or reach wide (side plank, bench press, leg press…). This finds every clip whose
# figure or machine reaches outside that square and rebuilds it from a wider crop at its own wide shape (360 px tall), so the
# whole move shows. The players fit videos inside their box (object-fit: contain on white), never cropping them. Run after build-exercise-videos.mjs. Needs numpy and ffmpeg with libx264.
# Usage: python refit-wide.py <ffmpeg> "<source pack folder>"
import json, subprocess, sys
from pathlib import Path
import numpy as np

FF, ROOT = sys.argv[1], Path(sys.argv[2])
HERE = Path(__file__).parent
OUT = HERE.parent.parent / "public/exercises/v1"
HEIGHT, MARGIN = 360, 80

def extent(src: Path) -> tuple[int, int]:
    """Leftmost and rightmost non-white column over the whole clip, in source pixels (1920 wide)."""
    raw = subprocess.run([FF, "-loglevel", "error", "-i", str(src), "-vf", "fps=2,scale=480:270,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    cols = np.where(((np.frombuffer(raw, np.uint8).reshape(-1, 270, 480) < 200).any(0)).sum(0) > 1)[0]
    return int(cols[0]) * 4, int(cols[-1]) * 4 + 4

def main() -> None:
    fixed = []
    for eid, entry in json.loads((HERE / "map.json").read_text()).items():
        for fig in ("m", "f"):
            if not entry.get(fig): continue
            src = ROOT / entry[fig]
            x0, x1 = extent(src)
            if x0 >= 420 and x1 <= 1500: continue  # fits the centre square already
            width = min(1920, max(1080, x1 - x0 + 2 * MARGIN)) // 2 * 2
            left = min(max(0, (x0 + x1) // 2 - width // 2), 1920 - width)
            vf = f"crop={width}:1080:{left}:0,scale=-2:{HEIGHT}:flags=lanczos,format=yuv420p"
            mp4, jpg = OUT / f"{eid}-{fig}.mp4", OUT / f"{eid}-{fig}.jpg"
            subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(src), "-vf", vf, "-an", "-c:v", "libx264", "-profile:v", "main", "-b:v", "250k", "-maxrate", "400k", "-bufsize", "800k", "-g", "60", "-r", "30", "-movflags", "+faststart", str(mp4)], check=True)
            subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(mp4), "-frames:v", "1", "-q:v", "4", str(jpg)], check=True)
            fixed.append(f"{eid}-{fig}")
    assert fixed, "nothing was wide: check the source folder"
    print(len(fixed), "refitted:", " ".join(fixed))

main()
