"""Rebuild the offline handscroll panoramas and their reading tiles with Pillow.

Run from any directory with Python 3 and Pillow. The checked-in source recipes
record each retained portion of each photograph in physical left-to-right order.
Quad points run upper-left, lower-left, lower-right, upper-right as in Pillow.
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RECIPES = Path(__file__).with_name("scroll-sources.json")
# Trusted local museum scans include very wide full-resolution handscrolls.
Image.MAX_IMAGE_PIXELS = 180_000_000


def render(work_id, recipe):
    parts = recipe["strips"]
    height = recipe["height"]
    width = sum(strip["width"] for strip in parts)
    canvas = Image.new("RGB", (width, height))
    offset = 0
    for strip in parts:
        with Image.open(ROOT / strip["local"]) as source:
            if "quad" in strip:
                part = source.convert("RGB").transform(
                    (strip["width"], height), Image.Transform.QUAD, strip["quad"],
                    resample=Image.Resampling.BICUBIC, fillcolor=tuple(recipe.get("background", (0, 0, 0))))
            else:
                part = source.convert("RGB").resize(
                    (strip["width"], height), Image.Resampling.LANCZOS)
            canvas.paste(part, (offset, 0))
        offset += strip["width"]
    folder = Path("馆藏图档/连卷") / work_id
    (ROOT / folder).mkdir(parents=True, exist_ok=True)
    prefix = recipe.get("outputPrefix", "")
    overview = folder / (prefix + "overview.webp")
    reduced = canvas.copy()
    reduced.thumbnail(tuple(recipe.get("overviewLimit", (4800, 1150))), Image.Resampling.LANCZOS)
    reduced.save(ROOT / overview, quality=88, method=4)
    tiles = []
    if reduced.size != canvas.size or width > 2400:
        tile_width = recipe.get("tileWidth", 1152)
        for x in range(0, width, tile_width):
            right = min(x + tile_width, width)
            name = f"{prefix}{x:05}.webp" if prefix else f"read-{len(tiles)+1:02}.webp"
            target = folder / name
            canvas.crop((x, 0, right, height)).save(ROOT / target, quality=91, method=4)
            tiles.append({"local":str(target),"x":x,"width":right-x})
    result = {k:recipe[k] for k in ("title","scope","source","credit")}
    if "startX" in recipe:
        result["startX"]=recipe["startX"]
    result.update(overview=str(overview), width=width, height=height, tiles=tiles,
                  parts=list(dict.fromkeys(strip["local"] for strip in reversed(parts))))
    return result


if __name__ == "__main__":
    rolls={}
    for work_id, entry in json.loads(RECIPES.read_text()).items():
        rolls[work_id] = {"rolls":[render(work_id, r) for r in entry["rolls"]]}
    lines=[json.dumps(k,ensure_ascii=False)+":"+json.dumps(v,ensure_ascii=False,separators=(",",":"))
           for k,v in rolls.items()]
    (ROOT / "museum/scroll-editions.js").write_text(
        "// One entry per photographed physical scroll. Pixel x increases to the right.\n"
        "window.MuseumScrollEditions={\n"+",\n".join(lines)+"\n};\n")
