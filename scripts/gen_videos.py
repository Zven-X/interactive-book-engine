#!/usr/bin/env python3
"""Generate image-to-video clips for a book via the `gflow` CLI.

Usage: python3 scripts/gen_videos.py <slug>

Reads books/<slug>/media.json:
  { "videos": [ {"frame": "assets/images/01.png", "out": "assets/videos/01.mp4", "prompt": "..."} ],
    "model": "veo-lite", "aspect": "16:9" }
Paths are relative to books/<slug>/public/. Existing outputs are skipped.
"""
import json, shutil, subprocess, sys
from pathlib import Path

slug = sys.argv[1]
pub = Path(__file__).resolve().parent.parent / "books" / slug / "public"
cfg = json.loads((pub.parent / "media.json").read_text())
gflow = shutil.which("gflow") or str(Path.home() / ".local/bin/gflow")
for v in cfg.get("videos", []):
    out = pub / v["out"]
    if out.exists():
        print("skip", out); continue
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([gflow, "video", "i2v", "--initial-frame", str(pub / v["frame"]), v["prompt"],
                    "--aspect", cfg.get("aspect", "16:9"), "--model", cfg.get("model", "veo-lite"),
                    "--out-file", str(out)], check=True)
