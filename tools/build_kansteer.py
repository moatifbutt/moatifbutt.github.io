#!/usr/bin/env python3
"""Media for the KANSteer project page (assets/demos/kansteer/).

Everything comes from the paper or the talk, nothing is generated here:
  - comparison tiles: the original 1024 px images embedded in the paper PDFs
  - figures: PCA plot and extrapolation figure (paper), method overview (talk)
  - motion/*.mp4: the steering animations from the talk slides

    python3 -m pip install pillow pymupdf
    python3 tools/build_kansteer.py --paper <paper dir> --talk <KANSteer_oral.pptx> --ffmpeg <ffmpeg>
"""
import argparse
import io
import subprocess
import tempfile
import zipfile
from pathlib import Path

import pymupdf
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets" / "demos" / "kansteer"
TILE = 512

# concept: (pdf, linear row, KANSteer row, first column, number of steps).
# Both rows of a pair start from the same seed.
PAIRS = {
    "hair": ("app_hair_curliness", 1, 4, 0, 8),
    "age": ("qualitative_results", 1, 0, 5, 5),
    "expression": ("app_facial_emotion", 0, 3, 0, 8),
    "season": ("qualitative_results", 5, 4, 0, 5),
    "cake": ("app_decoration", 1, 4, 0, 8),
    "beard": ("app_beard", 2, 5, 0, 8),
}

# animation in the talk -> file name
MOTION = {
    91: "dog", 93: "leaf", 94: "banana", 95: "pasta", 96: "padlock", 98: "house",
    92: "dinosaur", 102: "climate", 103: "flood", 104: "fog", 105: "altitude", 106: "motion_blur",
}


def image_grid(pdf: Path) -> list[list[Image.Image]]:
    """Embedded images of a one-page figure as rows, top to bottom, left to right."""
    doc = pymupdf.open(pdf)
    infos = sorted(doc[0].get_image_info(xrefs=True), key=lambda i: i["bbox"][1])
    rows: list[list[dict]] = []
    for info in infos:
        if rows and abs(rows[-1][0]["bbox"][1] - info["bbox"][1]) < 8:
            rows[-1].append(info)
        else:
            rows.append([info])
    grid = []
    for row in rows:
        row.sort(key=lambda i: i["bbox"][0])
        grid.append([Image.open(io.BytesIO(doc.extract_image(i["xref"])["image"])).convert("RGB") for i in row])
    return grid


def save(im: Image.Image, path: Path, quality: int = 84) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, quality=quality, optimize=True, progressive=True)


def tiles(paper: Path) -> None:
    grids = {}
    for name, (pdf, linear, kan, col, n) in PAIRS.items():
        grid = grids.setdefault(pdf, image_grid(paper / "images" / f"{pdf}.pdf"))
        for tag, row in (("linear", linear), ("kan", kan)):
            for k in range(n):
                save(grid[row][col + k].resize((TILE, TILE), Image.LANCZOS), OUT / f"{name}_{tag}_{k}.jpg")


def page_crop(pdf: Path, page: int, box: tuple, width: int, out: Path) -> None:
    """Render a region (fractions of the page) to the given pixel width."""
    p = pymupdf.open(pdf)[page]
    r = p.rect
    clip = pymupdf.Rect(box[0] * r.width, box[1] * r.height, box[2] * r.width, box[3] * r.height)
    pix = p.get_pixmap(matrix=pymupdf.Matrix(width / clip.width, width / clip.width), clip=clip)
    save(Image.frombytes("RGB", (pix.width, pix.height), pix.samples), out, 90)


def motion(talk: Path, ffmpeg: str) -> None:
    (OUT / "motion").mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(talk) as z, tempfile.TemporaryDirectory() as tmp:
        for num, name in MOTION.items():
            gif = Image.open(io.BytesIO(z.read(f"ppt/media/image{num}.gif")))
            lines, last = [], None
            for k in range(gif.n_frames):
                gif.seek(k)
                # drop the strength bar below the image; the page draws its own frame
                last = Path(tmp) / f"{name}_{k:03d}.png"
                gif.convert("RGB").crop((0, 0, 360, 360)).save(last)
                lines += [f"file '{last}'", f"duration {gif.info['duration'] / 1000}"]
            lines.append(f"file '{last}'")
            listing = Path(tmp) / f"{name}.txt"
            listing.write_text("\n".join(lines))
            subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing),
                            "-vf", "fps=20", "-c:v", "libx264", "-crf", "25", "-preset", "slow", "-pix_fmt", "yuv420p",
                            "-movflags", "+faststart", "-an", str(OUT / "motion" / f"{name}.mp4")], check=True)
            gif.seek(0)
            save(gif.convert("RGB").crop((0, 0, 360, 360)), OUT / "motion" / f"{name}.jpg", 82)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--paper", type=Path, required=True)
    ap.add_argument("--talk", type=Path, required=True, help="KANSteer_oral.pptx, with the PDF export next to it")
    ap.add_argument("--ffmpeg", default="ffmpeg")
    a = ap.parse_args()
    tiles(a.paper)
    page_crop(a.paper / "images" / "steering_motivation.pdf", 0, (0.0, 0.09, 0.612, 1.0), 1500, OUT / "fig_pca.jpg")
    page_crop(a.talk.with_suffix(".pdf"), 10, (0.09, 0.208, 0.908, 0.945), 1800, OUT / "fig_method.jpg")
    page_crop(a.paper / "images" / "steering_extrapolation.pdf", 0, (0, 0, 1, 1), 1600, OUT / "fig_extrapolation.jpg")
    motion(a.talk, a.ffmpeg)
