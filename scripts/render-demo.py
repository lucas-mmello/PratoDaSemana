"""Render the narrated demo from real Chrome captures and a timed script.

Requires Pillow and imageio-ffmpeg. Run capture-demo.mjs first. Set DEMO_WORK
to override the default temporary capture directory.
"""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "docs" / "media"
WORK = Path(os.environ.get("DEMO_WORK", Path(tempfile.gettempdir()) / "prato-demo-frames"))
SCRIPT = json.loads((MEDIA / "roteiro-temporizado.json").read_text(encoding="utf-8"))
W, H, FPS = 1280, 720, 24
FONT_DIR = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"


def font(name, size):
    try:
        return ImageFont.truetype(str(FONT_DIR / name), size)
    except OSError:
        return ImageFont.truetype("DejaVuSans.ttf", size)


regular = font("segoeui.ttf", 24)
small = font("segoeui.ttf", 17)
bold = font("segoeuib.ttf", 24)
heading = font("georgia.ttf", 37)
BG, WHITE, MUTED, ACCENT = "#122d29", "#f6f4ec", "#b8d0c7", "#80c8ad"


def scene_image(filename, title, index):
    base = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(base)
    draw.text((42, 13), "PRATO DA SEMANA", font=bold, fill=WHITE)
    draw.text((W - 42, 17), title.upper(), font=small, fill=MUTED, anchor="ra")
    draw.line((42, 45, W - 42, 45), fill="#41635a", width=1)
    shot = Image.open(WORK / (filename + ".png")).convert("RGB")
    if filename == "celular":
        shot.thumbnail((330, 588), Image.Resampling.LANCZOS)
        x, y = 365, 53
        draw.rounded_rectangle((x-5, y-5, x+shot.width+5, y+shot.height+5), 15, fill="#41635a")
        base.paste(shot, (x, y))
        draw.text((745, 200), "Na web e", font=heading, fill=WHITE)
        draw.text((745, 250), "no celular.", font=heading, fill=WHITE)
        draw.text((745, 322), "Instalável como PWA", font=regular, fill=ACCENT)
        draw.text((745, 365), "Dados locais e acesso offline", font=small, fill=MUTED)
    else:
        shot = shot.resize((1080, 590), Image.Resampling.LANCZOS)
        draw.rounded_rectangle((96, 51, 1184, 646), 9, fill="#41635a")
        base.paste(shot, (100, 54))
    return base


def caption_layer(text):
    layer = Image.new("RGBA", (W, H))
    draw = ImageDraw.Draw(layer)
    if text:
        words, lines, line = text.split(), [], ""
        for word in words:
            candidate = (line + " " + word).strip()
            if line and draw.textlength(candidate, font=regular) > 1110:
                lines.append(line)
                line = word
            else:
                line = candidate
        if line:
            lines.append(line)
        for n, value in enumerate(lines):
            draw.text((W // 2, 679 + (n-(len(lines)-1)/2)*27), value, font=regular, fill=WHITE, anchor="mm")
    return layer


def main():
    scenes, cues = SCRIPT["scenes"], SCRIPT["cues"]
    bases = [scene_image(name, title, i) for i, (_, name, title) in enumerate(scenes)]
    captions = [caption_layer(c["text"]) for c in cues]
    command = [
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-hide_banner", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0",
        "-i", str(MEDIA / "narracao-demo.mp3"), "-af", "apad", "-t", str(SCRIPT["duration"]),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(MEDIA / "prato-da-semana-demo.mp4")
    ]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    try:
        for frame in range(round(SCRIPT["duration"] * FPS)):
            t = frame / FPS
            scene = max(i for i, (start, _, _) in enumerate(scenes) if start <= t)
            base = bases[scene].copy()
            elapsed = t - scenes[scene][0]
            if scene and elapsed < 0.25:
                base = Image.blend(bases[scene-1], base, min(1, elapsed / 0.25))
            cue = next((i for i, c in enumerate(cues) if c["start"] <= t <= c["end"]), None)
            if cue is not None:
                base.paste(captions[cue], (0, 0), captions[cue])
            draw = ImageDraw.Draw(base)
            draw.line((42, 704, 42 + (W-84)*t/SCRIPT["duration"], 704), fill=ACCENT, width=2)
            process.stdin.write(base.tobytes())
    finally:
        process.stdin.close()
    if process.wait() != 0:
        raise RuntimeError("Falha na renderização do vídeo")


if __name__ == "__main__":
    main()
