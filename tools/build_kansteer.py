#!/usr/bin/env python3
"""Media for the KANSteer project page (assets/demos/kansteer/).

Everything comes from the paper or the talk, nothing is generated here:
  - comparison tiles: the original 1024 px images embedded in the paper PDFs
  - figures: PCA plots (paper), method overview (talk)
  - wall/*.jpg: frames of the steering animations from the talk slides

    python3 -m pip install pillow pymupdf
    python3 tools/build_kansteer.py --paper <paper dir> --talk <KANSteer_oral.pptx>
"""
import argparse
import io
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
    "cake": ("app_decoration", 1, 4, 0, 8),
    "beard": ("app_beard", 2, 5, 0, 8),
    # both methods fitted on the first three attributes only
    "extra_hair": ("steering_extrapolation", 0, 1, 0, 7),
    "extra_cake": ("steering_extrapolation", 2, 3, 0, 7),
}

# animation in the talk -> file name
WALL = {
    91: "dog", 93: "leaf", 94: "banana", 95: "pasta", 96: "padlock", 98: "house",
    92: "dinosaur", 102: "climate", 103: "flood", 104: "fog", 105: "altitude", 106: "motion_blur",
}
FRAMES = 16  # keep in sync with assets/js/custom/kansteer.js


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


def plots(paper: Path) -> None:
    """The two PCA plots of the motivation figure, without the labels added on top."""
    doc = pymupdf.open(paper / "images" / "steering_motivation.pdf")
    infos = sorted((i for i in doc[0].get_image_info(xrefs=True) if i["width"] == 720), key=lambda i: i["bbox"][0])
    for name, info in zip(("hair", "age"), infos):
        im = Image.open(io.BytesIO(doc.extract_image(info["xref"])["image"])).convert("RGB")
        im.save(OUT / f"pca_{name}.png", optimize=True)


def page_crop(pdf: Path, page: int, box: tuple, width: int, out: Path) -> None:
    """Render a region (fractions of the page) to the given pixel width."""
    p = pymupdf.open(pdf)[page]
    r = p.rect
    clip = pymupdf.Rect(box[0] * r.width, box[1] * r.height, box[2] * r.width, box[3] * r.height)
    pix = p.get_pixmap(matrix=pymupdf.Matrix(width / clip.width, width / clip.width), clip=clip)
    save(Image.frombytes("RGB", (pix.width, pix.height), pix.samples), out, 90)


def wall(talk: Path) -> None:
    """One horizontal strip of FRAMES images per concept: the upward half of each animation."""
    (OUT / "wall").mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(talk) as z:
        for num, name in WALL.items():
            gif = Image.open(io.BytesIO(z.read(f"ppt/media/image{num}.gif")))
            strip = Image.new("RGB", (320 * FRAMES, 320))
            for k in range(FRAMES):
                gif.seek(round(k * (gif.n_frames // 2) / (FRAMES - 1)))
                # drop the strength bar below the image
                tile = gif.convert("RGB").crop((0, 0, 360, 360)).resize((320, 320), Image.LANCZOS)
                strip.paste(tile, (k * 320, 0))
            save(strip, OUT / "wall" / f"{name}.jpg", 78)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--paper", type=Path, required=True)
    ap.add_argument("--talk", type=Path, required=True, help="KANSteer_oral.pptx, with the PDF export next to it")
    a = ap.parse_args()
    tiles(a.paper)
    plots(a.paper)
    page_crop(a.talk.with_suffix(".pdf"), 10, (0.09, 0.208, 0.908, 0.945), 1800, OUT / "fig_method.jpg")
    wall(a.talk)
