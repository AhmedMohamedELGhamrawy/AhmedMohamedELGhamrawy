#!/usr/bin/env python3
"""Turn course lesson videos into study material: a timestamped transcript
and key screenshots for every lesson.

Usage:
    python3 process_lessons.py <videos_dir> <out_dir> [--model small] [--lang ar]
                               [--scene 0.3] [--max-frames 40] [--every 20]

For each video (sorted by name, so number your files 01_, 02_ ...) it writes:
    <out_dir>/<lesson>/transcript.md   timestamped transcript
    <out_dir>/<lesson>/frames/*.jpg    screenshots at scene changes,
                                       named by timestamp (t0123s.jpg)
    <out_dir>/<lesson>/meta.json       duration, language, frame list
and a course-level <out_dir>/course_map.md with every lesson and its length.

Lessons that already have transcript.md are skipped, so the script can be
re-run after an interruption.

Needs: ffmpeg on PATH, and `pip install faster-whisper`.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

VIDEO_EXT = {".mp4", ".mkv", ".mov", ".webm", ".m4v", ".avi"}
AUDIO_EXT = {".mp3", ".m4a", ".wav", ".aac", ".ogg"}


def duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True, text=True, check=True).stdout.strip()
    return float(out or 0)


def load_audio(path: Path):
    """Decode to 16 kHz mono float32 with ffmpeg (avoids PyAV version issues)."""
    import numpy as np
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", "16000",
         "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def fmt(t: float) -> str:
    t = int(t)
    return f"{t // 3600:02d}:{t % 3600 // 60:02d}:{t % 60:02d}" if t >= 3600 else f"{t // 60:02d}:{t % 60:02d}"


def extract_frames(video: Path, frames_dir: Path, scene: float, max_frames: int, every: int) -> list:
    """Grab frames where the screen changes, plus one every `every` seconds as a floor."""
    frames_dir.mkdir(parents=True, exist_ok=True)
    tmp = frames_dir / "_raw"
    tmp.mkdir(exist_ok=True)
    vf = (f"select='gt(scene,{scene})+isnan(prev_selected_t)+gte(t-prev_selected_t,{every})',"
          "scale='min(1280,iw)':-2,showinfo")
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "info", "-i", str(video), "-vf", vf,
         "-vsync", "vfr", "-q:v", "4", str(tmp / "%05d.jpg")],
        capture_output=True, text=True)
    times = []
    for line in proc.stderr.splitlines():
        if "pts_time:" in line and "showinfo" in line:
            times.append(float(line.split("pts_time:")[1].split()[0]))
    raw = sorted(tmp.glob("*.jpg"))
    pairs = list(zip(raw, times))
    # Keep at most max_frames, spread evenly over the lesson.
    if len(pairs) > max_frames:
        step = len(pairs) / max_frames
        keep = {int(i * step) for i in range(max_frames)}
        pairs = [p for i, p in enumerate(pairs) if i in keep]
    names = []
    kept = {p for p, _ in pairs}
    for p, t in pairs:
        name = f"t{int(t):04d}s.jpg"
        p.rename(frames_dir / name)
        names.append({"file": name, "time": fmt(t)})
    for p in raw:
        if p not in kept and p.exists():
            p.unlink()
    tmp.rmdir()
    return names


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("videos_dir")
    ap.add_argument("out_dir")
    ap.add_argument("--model", default="small", help="tiny|base|small|medium|large-v3")
    ap.add_argument("--lang", default=None, help="force language, e.g. ar or en (default: auto)")
    ap.add_argument("--scene", type=float, default=0.3, help="scene-change threshold 0-1")
    ap.add_argument("--max-frames", type=int, default=40)
    ap.add_argument("--every", type=int, default=20, help="at least one frame every N seconds")
    ap.add_argument("--no-frames", action="store_true")
    a = ap.parse_args()

    src, out = Path(a.videos_dir), Path(a.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    files = sorted(p for p in src.rglob("*") if p.suffix.lower() in VIDEO_EXT | AUDIO_EXT)
    if not files:
        sys.exit(f"No video/audio files found in {src}")

    from faster_whisper import WhisperModel
    model = WhisperModel(a.model, device="cpu", compute_type="int8")

    rows = []
    for i, f in enumerate(files, 1):
        lesson = out / f"{i:03d}_{f.stem}"
        lesson.mkdir(exist_ok=True)
        dur = duration(f)
        rows.append((i, f.relative_to(src), dur, lesson.name))
        if (lesson / "transcript.md").exists():
            print(f"[{i}/{len(files)}] skip (done): {f.name}")
            continue
        print(f"[{i}/{len(files)}] {f.name} ({fmt(dur)})", flush=True)

        frames = []
        if not a.no_frames and f.suffix.lower() in VIDEO_EXT:
            frames = extract_frames(f, lesson / "frames", a.scene, a.max_frames, a.every)

        segs, info = model.transcribe(load_audio(f), language=a.lang, vad_filter=True, beam_size=5)
        lines = [f"# {f.stem}\n", f"Source: `{f.relative_to(src)}` · Duration: {fmt(dur)} · "
                 f"Language: {info.language}\n"]
        for s in segs:
            lines.append(f"[{fmt(s.start)}] {s.text.strip()}")
        (lesson / "transcript.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
        (lesson / "meta.json").write_text(json.dumps(
            {"source": str(f.relative_to(src)), "duration_s": round(dur), "language": info.language,
             "frames": frames}, ensure_ascii=False, indent=1), encoding="utf-8")

    total = sum(r[2] for r in rows)
    md = ["# Course map\n", f"{len(rows)} lessons · {fmt(total)} total\n",
          "| # | Lesson | Length | Folder |", "|---|---|---|---|"]
    md += [f"| {i} | {name} | {fmt(d)} | `{folder}` |" for i, name, d, folder in rows]
    (out / "course_map.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"Done. {len(rows)} lessons, {fmt(total)}. Map: {out / 'course_map.md'}")


if __name__ == "__main__":
    main()
