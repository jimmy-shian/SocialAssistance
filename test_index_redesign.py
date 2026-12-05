import re
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent

PUBLIC_PAGES = [
    "index.html",
    "about.html",
    "services.html",
    "explore.html",
    "provider.html",
    "blog.html",
    "404.html",
]

JS_FILES = [
    "js/utils/html.js",
    "js/toast.js",
    "js/lightbox.js",
    "js/motion.js",
    "js/navFooter.js",
    "js/render-index.js",
    "js/map-index.js",
    "js/about.js",
    "js/services.js",
    "js/explore.js",
    "js/provider-detail.js",
    "js/blog.js",
    "js/main.js",
]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def require_contains(path, needles):
    content = read(path)
    ok = True
    for needle in needles:
        if needle not in content:
            print(f"FAIL {path}: missing {needle!r}")
            ok = False
    if ok:
        print(f"OK   {path}: required tokens present")
    return ok


def forbid_contains(path, needles):
    content = read(path)
    ok = True
    for needle in needles:
        if needle in content:
            print(f"FAIL {path}: forbidden legacy token present: {needle!r}")
            ok = False
    if ok:
        print(f"OK   {path}: forbidden legacy tokens absent")
    return ok


def test_editorial_contracts():
    checks = [
        require_contains("css/base.css", ["--paper: #F5F2EB", "--ink: #1A1917", "--forest: #243B31", "--terracotta: #B35232", "Noto Serif TC", "0.01ms"]),
        forbid_contains("css/base.css", ["--motion-interaction: 1.5s", "animation-duration: 1000ms", "--radius-card: 24px"]),
        require_contains("js/render-index.js", ["home-hero__grid", "hero-carousel", "hero-progress-fill", "service-directory", "featured-grid", "achievement-grid", "news-columns", "chiayi-map", "region-tabs"]),
        forbid_contains("js/render-index.js", ["draw-svg", "home-hero__waves", "FIG. "]),
        require_contains("js/map-index.js", ["createPopupElement", "region-tabs", "buildGoogleMapsUrl"]),
        forbid_contains("js/map-index.js", ["window.open('${href}'", "onclick="]),
        require_contains("js/about.js", ["team-entry", "sdg-editorial-grid", "chronicle-list", "achievement-grid"]),
        forbid_contains("js/about.js", ["requestAnimationFrame", "data-to"]),
        require_contains("js/services.js", ["service-chapter", "photo-contact-sheet", "services-gallery"]),
        forbid_contains("js/services.js", ["gallery-carousel-track", ".replace(/</g, '<')"]),
        require_contains("js/explore.js", ["resource-layout", "resource-keyword", "resource-category", "resource-location", "buildGoogleMapsUrl"]),
        forbid_contains("js/explore.js", ["L.map", "explore-map", "custom-select"]),
        require_contains("js/provider-detail.js", ["provider-layout", "anchor-list", "flow-list", "provider-interview-link", "buildGoogleMapsUrl"]),
        forbid_contains("js/provider-detail.js", ["${false ?", ".replace(/</g, '<')"]),
        require_contains("js/blog.js", ["blog-layout", "blog-lightbox-modal", "sanitizeReturnUrl", "isPlaceholderCover", "blog-fab"]),
        forbid_contains("js/blog.js", [".replace(/</g, '<')"]),
        require_contains("js/lightbox.js", ["magazine-folio", "magazine-folio__spread", "folio-plate-num"]),
        require_contains("js/motion.js", ["SiteMotion", "scroll-progress", "IntersectionObserver"]),
        require_contains("css/components.css", [".magazine-folio", ".floating-fab", ".mobile-drawer-panel", ".scroll-progress"]),
        require_contains("js/utils/html.js", ["escapeHtml", "sanitizeUrl", "sanitizeReturnUrl", "buildGoogleMapsUrl", "buildImgTag"]),
    ]
    return all(checks)


def test_no_public_dark_mode():
    ok = True
    public_files = ["css/base.css", "css/components.css", "css/utilities.css", "js/main.js", "js/navFooter.js"] + PUBLIC_PAGES
    for path in public_files:
        content = read(path)
        for token in ("html.dark", "prefers-color-scheme", "toggle-theme"):
            if token in content:
                print(f"FAIL {path}: dark mode token present: {token}")
                ok = False
    if ok:
        print("OK   public files: single light warm-paper theme verified")
    return ok


def test_local_image_refs():
    ok = True
    pattern = re.compile(r"['\"](\./img/[^'\"]+)['\"]")
    scan_files = PUBLIC_PAGES + [str(p.relative_to(ROOT)) for p in (ROOT / "js").rglob("*.js")]
    missing = []
    for rel in scan_files:
        text = read(rel)
        for ref in pattern.findall(text):
            target = ROOT / ref.lstrip("./")
            if not target.exists():
                missing.append((rel, ref))
    if missing:
        for rel, ref in missing[:20]:
            print(f"FAIL missing image ref in {rel}: {ref}")
        ok = False
    else:
        print("OK   all local ./img/ references exist on disk")
    return ok


def test_js_syntax():
    ok = True
    for js in JS_FILES:
        result = subprocess.run(["node", "--check", str(ROOT / js)], capture_output=True, text=True, check=False)
        if result.returncode != 0:
            print(f"FAIL {js}: syntax error")
            print(result.stderr)
            ok = False
    if ok:
        print("OK   all core JS files passed node --check")
    return ok


def test_security_unit():
    script = r"""
const fs = require('fs');
const vm = require('vm');
const ctx = {
  URL: URL,
  window: { location: { href: 'https://www.soundcore3co.com/blog.html', origin: 'https://www.soundcore3co.com' } }
};
ctx.window.window = ctx.window;
vm.runInNewContext(fs.readFileSync('js/utils/html.js', 'utf8'), ctx);
const U = ctx.window.SiteUtils;
const assert = (cond, msg) => { if (!cond) { console.error('ASSERT FAIL:', msg); process.exit(1); } };
assert(U.escapeHtml('<script>"\'&</script>') === '&lt;script&gt;&quot;&#39;&amp;&lt;/script&gt;', 'escapeHtml');
assert(U.sanitizeUrl('javascript:alert(1)') === '', 'block javascript:');
assert(U.sanitizeUrl('https://maps.google.com/?q=1') === 'https://maps.google.com/?q=1', 'allow https');
assert(U.sanitizeReturnUrl('https://evil.example/phish') === null, 'block cross-origin returnUrl');
assert(U.sanitizeReturnUrl('https://www.soundcore3co.com/provider.html?id=abc#interview') === '/provider.html?id=abc#interview', 'allow same-origin returnUrl');
assert(U.buildGoogleMapsUrl({ coords: { lat: 23.48, lng: 120.46 } }).includes('google.com/maps'), 'buildGoogleMapsUrl coords');
console.log('OK   SiteUtils security unit assertions passed');
"""
    res = subprocess.run(["node", "-e", script], cwd=str(ROOT), capture_output=True, text=True, check=False)
    print(res.stdout.strip())
    if res.returncode != 0:
        print(res.stderr.strip())
        return False
    return True


if __name__ == "__main__":
    tests = [
        test_editorial_contracts,
        test_no_public_dark_mode,
        test_local_image_refs,
        test_js_syntax,
        test_security_unit,
    ]
    results = [test() for test in tests]
    if all(results):
        print("All v2.0 redesign checks passed.")
        sys.exit(0)
    print("Some v2.0 redesign checks failed.")
    sys.exit(1)
