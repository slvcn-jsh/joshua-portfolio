"""Prepare the supplied PCOSina AVP for the portfolio; never modify the master.

Requires existing ffmpeg/ffprobe on PATH. Run from any directory:
    python scripts/prepare-pcosina-media.py [--source PATH]
No cloud service, speech API, or generated replacement footage is used.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import shutil
import struct
import subprocess
from datetime import datetime, timezone


ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "public/demos/pcosina/media"
INSPECTED_MASTER_SHA256 = "e2d3bd79e440bccd379307e24c5da89d70ca5017c30a63249d8c42c3b5068b35"


def run(*arguments: str) -> str:
    return subprocess.run(arguments, check=True, capture_output=True, text=True).stdout.strip()


def probe(path: Path) -> dict:
    return json.loads(run("ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)))


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def audio_hash(path: Path) -> str:
    return run("ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-c:a", "copy", "-f", "hash", "-hash", "sha256", "-").removeprefix("SHA256=")


def box_positions(path: Path) -> dict[str, int]:
    boxes = {}
    with path.open("rb") as source:
        while header := source.read(8):
            if len(header) != 8:
                raise ValueError("Incomplete MP4 box header")
            offset = source.tell() - 8
            size, kind = struct.unpack(">I4s", header)
            if size == 1:
                size = struct.unpack(">Q", source.read(8))[0]
            boxes[kind.decode("ascii", errors="replace")] = offset
            if not size:
                break
            source.seek(offset + size)
    return boxes


def stream_summary(info: dict) -> dict:
    video = next(stream for stream in info["streams"] if stream["codec_type"] == "video")
    audio = next(stream for stream in info["streams"] if stream["codec_type"] == "audio")
    return {
        "durationSeconds": float(info["format"]["duration"]),
        "video": {"codec": video["codec_name"], "width": video["width"], "height": video["height"], "frameRate": video["avg_frame_rate"], "pixelFormat": video["pix_fmt"]},
        "audio": {"codec": audio["codec_name"], "sampleRateHz": int(audio["sample_rate"]), "channels": audio["channels"]},
        "subtitleStreamCount": sum(stream["codec_type"] == "subtitle" for stream in info["streams"]),
    }


OVERVIEW_CSS = """body {
  font: 1rem/1.7 system-ui, sans-serif;
  max-width: 48rem;
  margin: 3rem auto;
  padding: 0 1.25rem;
  color: #292329;
  background: #fffaf8;
}
h1, h2 { line-height: 1.2; }
a { color: #8c3a45; }
section { margin: 2rem 0; }
small { font-size: .9rem; }
:focus-visible { outline: 3px solid #8c3a45; outline-offset: 4px; }
@view-transition { navigation: auto; }
::view-transition-group(root) { animation-duration: 180ms; }
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(root) { animation: none; }
}
"""


OVERVIEW = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>PCOSina video — written overview</title>
<meta name="description" content="A written overview of the supplied PCOSina project presentation, including its Android screens and meal-planning approach. This is not a verbatim transcript.">
<link rel="stylesheet" href="/demos/pcosina/media/overview.css"></head>
<body><main><p><a href="/projects/pcosina#product">Back to PCOSina</a></p>
<h1>PCOSina project video</h1><p><strong>Written overview, not a verbatim transcript.</strong> The supplied 2-minute-40-second project video has captions embedded in its picture. It does not contain a separate subtitle track that can be extracted into selectable captions.</p>
<p>This overview describes the inspected footage. It does not reproduce the narration word for word, describe every sound, or replace a fully reviewed accessible transcript.</p>
<section><h2>Planning around everyday needs</h2><p>The video introduces a person choosing and preparing meals at home. Graphics bring together budget, available time, restrictions, goals, and ingredients already in the pantry.</p></section>
<section><h2>From a profile to a week of meals</h2><p>Recorded Android screens show profile setup and a weekly meal plan. A graphic lays out 21 meal slots: breakfast, lunch, and dinner over seven days. The presentation then focuses on a day of meals and its estimated nutrition.</p></section>
<section><h2>Groceries, cooking, and reflection</h2><p>The footage shows the grocery list and pantry coverage, followed by meal preparation. Progress and review screens illustrate meal logging and feedback such as a plan being too expensive.</p></section>
<section><h2>The planning approach</h2><p>The presentation distinguishes hard-rule filtering, optional machine-learning ranking, and optimization that assembles the week. These are descriptions of the project, not medical advice or proof of a health outcome.</p></section>
<section><h2>About the recording</h2><p>This is an existing edited project presentation combining kitchen scenes, graphics, and recorded Android screens. The screens document the app version used when the presentation was produced; they are not a live capture of the browser preview. Background reminders and other Android-specific behavior should be assessed in the Android app.</p>
<p>PCOSina is a wellness decision-support project, not a diagnosis engine or a medical device. Nutrition and grocery prices shown in the project are estimates.</p></section>
<p><a href="/demos/pcosina/media/pcosina-avp.mp4">Open the captioned project video</a></p></main></body></html>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path.home() / "Downloads/PCOSINA_AVP_FINAL_MASTER_4K_CAPTIONED.mp4")
    args = parser.parse_args()
    source = args.source.resolve(strict=True)
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise SystemExit("Use an existing FFmpeg installation with ffmpeg and ffprobe on PATH.")
    MEDIA.mkdir(parents=True, exist_ok=True)
    target = MEDIA / "pcosina-avp.mp4"
    poster = MEDIA / "poster.jpg"
    if source == target.resolve():
        raise SystemExit("Source master and output must be different paths.")
    original_hash = sha256(source)
    if original_hash != INSPECTED_MASTER_SHA256:
        raise SystemExit("The source differs from the visually inspected master. Review its captions/content before changing the recorded source hash.")
    source_info = probe(source)
    source_summary = stream_summary(source_info)
    if source_summary["audio"]["codec"] != "aac":
        raise SystemExit("This preparation preserves the supplied AAC track exactly; the selected source is not AAC.")
    command = [
        "ffmpeg", "-hide_banner", "-loglevel", "warning", "-y", "-i", str(source),
        "-map", "0:v:0", "-map", "0:a:0", "-vf", "scale=1920:1080:flags=lanczos",
        "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-maxrate", "1600k", "-bufsize", "3200k",
        "-pix_fmt", "yuv420p", "-threads", "4", "-c:a", "copy", "-movflags", "+faststart", str(target),
    ]
    subprocess.run(command, check=True)
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-ss", "64", "-i", str(source), "-vf", "scale=1920:1080:flags=lanczos", "-frames:v", "1", "-q:v", "2", "-update", "1", str(poster)], check=True)
    output_info = probe(target)
    output_summary = stream_summary(output_info)
    if abs(output_summary["durationSeconds"] - source_summary["durationSeconds"]) > 0.1:
        raise RuntimeError("Duration changed unexpectedly")
    original_audio_hash = audio_hash(source)
    output_audio_hash = audio_hash(target)
    if original_audio_hash != output_audio_hash:
        raise RuntimeError("Audio packet payload changed unexpectedly")
    if sha256(source) != original_hash:
        raise RuntimeError("Source master changed during preparation")
    positions = box_positions(target)
    if positions.get("moov", float("inf")) > positions.get("mdat", 0):
        raise RuntimeError("Output does not have its moov box before mdat")
    subtitle_streams = [stream for stream in source_info["streams"] if stream["codec_type"] == "subtitle"]
    if subtitle_streams:
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(source), "-map", "0:s:0", str(MEDIA / "captions.vtt")], check=True)
    (MEDIA.parent / "transcript.html").write_text(OVERVIEW, encoding="utf-8")
    (MEDIA / "overview.css").write_text(OVERVIEW_CSS, encoding="utf-8")
    metadata = {
        "title": "PCOSina project presentation",
        "durationSeconds": output_summary["durationSeconds"],
        "width": output_summary["video"]["width"],
        "height": output_summary["video"]["height"],
        "captionMode": "burned-in",
        "sourceFilename": source.name,
        "videoSha256": sha256(target),
        "preparedAtUtc": datetime.now(timezone.utc).isoformat(),
        "source": {"fileName": source.name, "bytes": source.stat().st_size, "sha256": original_hash, **source_summary},
        "video": {"url": "/demos/pcosina/media/pcosina-avp.mp4", "bytes": target.stat().st_size, "sha256": sha256(target), "fastStart": True, **output_summary},
        "poster": {"url": "/demos/pcosina/media/poster.jpg", "sourceTimeSeconds": 64, "width": 1920, "height": 1080, "bytes": poster.stat().st_size, "sha256": sha256(poster)},
        "captions": {"burnedIn": True, "verification": "Visible in sampled source and derivative frames", "separateTrackAvailable": bool(subtitle_streams), "vttUrl": "/demos/pcosina/media/captions.vtt" if subtitle_streams else None},
        "audioVerification": {"method": "Original AAC stream copied without re-encoding; encoded audio packet SHA256 compared", "sourcePacketSha256": original_audio_hash, "outputPacketSha256": output_audio_hash, "match": True, "spokenContentTranscribed": False},
        "writtenOverview": {"url": "/demos/pcosina/transcript.html", "stylesheetUrl": "/demos/pcosina/media/overview.css", "kind": "written-overview", "isVerbatimTranscript": False},
        "processing": {"tool": run("ffmpeg", "-version").splitlines()[0], "videoEncoder": "libx264", "preset": "slow", "crf": 22, "maxVideoBitrate": "1600k", "bufferSize": "3200k", "audio": "stream-copy", "creativeChanges": False, "masterModified": False},
        "review": {"sampledSourceTimesSeconds": [8, 24, 40, 56, 64, 72, 88, 104, 120, 136, 152, 153], "observedContent": ["Kitchen narrative scenes", "Recorded Android profile, meal plan, grocery and progress screens", "Hard-rule filtering, optional ML ranking and optimization explanation"], "uiCaveat": "Edited recording documents the app version captured for this presentation; exact parity with today's Android build is not established by these samples.", "claimsCaveat": "Sampled frames do not establish clinical outcomes. No exhaustive review or verbatim transcription of spoken claims was performed."},
    }
    serialized = json.dumps(metadata, indent=2, ensure_ascii=False) + "\n"
    (MEDIA / "metadata.json").write_text(serialized, encoding="utf-8")
    (ROOT / "docs/pcosina-media-manifest.json").write_text(serialized, encoding="utf-8")
    print(json.dumps({"file": str(target.relative_to(ROOT)), "bytes": target.stat().st_size, "durationSeconds": output_summary["durationSeconds"], "audioUnchanged": True, "captions": "burned into video", "under40MB": target.stat().st_size < 40_000_000}))


if __name__ == "__main__":
    main()
