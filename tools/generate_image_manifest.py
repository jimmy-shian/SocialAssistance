import hashlib
import json
import re
import sys
from pathlib import Path
from PIL import Image, ImageOps

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "js" / "data"
DERIVED_DIR = ROOT / "img" / "derived"
MANIFEST_JS = DATA_DIR / "imageManifest.js"

REF_PATTERN = re.compile(r"['\"](\./img/[^'\"]+\.(?:webp|jpg|jpeg|png))['\"]", re.IGNORECASE)


def collect_referenced_images():
    refs = set()
    for path in DATA_DIR.glob("*.js"):
        if path.name == "imageManifest.js":
            continue
        text = path.read_text(encoding="utf-8")
        for match in REF_PATTERN.findall(text):
            norm = match.replace("\\", "/")
            if "/derived/" in norm or norm.endswith("soundcore3co-title.webp"):
                continue
            refs.add(norm)
    return sorted(refs)


def target_widths_for(rel_path):
    if "主頁大照片" in rel_path:
        return [480, 960, 1440]
    return [480, 960]


def build_manifest():
    DERIVED_DIR.mkdir(parents=True, exist_ok=True)
    refs = collect_referenced_images()
    manifest = {}
    generated_count = 0

    for rel in refs:
        clean_key = rel.lstrip("./")
        src_path = ROOT / clean_key
        if not src_path.exists():
            continue

        digest = hashlib.md5(clean_key.encode("utf-8")).hexdigest()[:10]
        try:
            with Image.open(src_path) as im:
                im = ImageOps.exif_transpose(im)
                if im.mode not in ("RGB", "RGBA"):
                    im = im.convert("RGB")
                orig_w, orig_h = im.size
                variants = []

                for tw in target_widths_for(clean_key):
                    if orig_w <= tw:
                        continue
                    th = max(1, round(orig_h * (tw / orig_w)))
                    out_name = f"{digest}_{tw}w.webp"
                    out_path = DERIVED_DIR / out_name
                    if not out_path.exists():
                        resized = im.resize((tw, th), Image.Resampling.LANCZOS)
                        resized.save(out_path, format="WEBP", quality=80, method=4)
                        generated_count += 1
                    variants.append({"w": tw, "src": f"./img/derived/{out_name}"})

                variants.append({"w": orig_w, "src": f"./{clean_key}"})
                manifest[clean_key] = {"w": orig_w, "h": orig_h, "variants": variants}
        except Exception as exc:
            print(f"WARN skipped {clean_key}: {exc}")

    payload = "window.imageManifest = " + json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + ";\n"
    MANIFEST_JS.write_text(payload, encoding="utf-8")
    print(f"Processed {len(manifest)} images, generated {generated_count} derived WebP files.")


if __name__ == "__main__":
    build_manifest()
