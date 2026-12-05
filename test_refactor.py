import os
import sys
import subprocess

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

RETAINED_HTML = [
    "index.html",
    "about.html",
    "services.html",
    "explore.html",
    "provider.html",
    "blog.html",
    "404.html",
]

REQUIRED_CSS = [
    "css/base.css",
    "css/components.css",
    "css/utilities.css",
]

REMOVED_FILES = [
    "admin.html",
    "js/admin.js",
    "js/config.js",
    "js/data-loader.js",
    "js/map-provider.js",
    "tailwind.config.js",
    "sw.js",
    "gas",
    "wix",
]

LEGACY_PUBLIC_REFS = [
    "css/style.css",
    "css/site-theme.css",
    "css/layout-asym.css",
    "css/carousel.css",
    "css/services-tape.css",
    "css/home-visual-depth.css",
    "css/services-section.css",
    "css/ui-refine.css",
    "theme-toggle",
    "cdn.tailwindcss.com",
]

REMOVED_PUBLIC_LINKS = [
    "member.html",
    "member-profile.html",
    "member-admin.html",
    "surveys.html",
    "admin.html",
]


def read(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def check_removed_backend():
    ok = True
    for target in REMOVED_FILES:
        if os.path.exists(target):
            print(f"FAIL removed target still exists: {target}")
            ok = False
    if ok:
        print("PASS deprecated backend and admin assets removed")
    return ok


def check_html_assets():
    ok = True
    for page in RETAINED_HTML:
        if not os.path.exists(page):
            print(f"FAIL missing {page}")
            ok = False
            continue
        html = read(page)
        page_ok = True
        for css in REQUIRED_CSS:
            if css not in html:
                print(f"FAIL {page}: missing {css}")
                page_ok = False
        if "js/utils/html.js" not in html:
            print(f"FAIL {page}: missing js/utils/html.js")
            page_ok = False
        for legacy in LEGACY_PUBLIC_REFS:
            if legacy in html:
                print(f"FAIL {page}: legacy reference {legacy}")
                page_ok = False
        for href in REMOVED_PUBLIC_LINKS:
            if href in html:
                print(f"FAIL {page}: public link points to removed page {href}")
                page_ok = False
        if page in ("explore.html", "provider.html") and "leaflet" in html.lower():
            print(f"FAIL {page}: Leaflet should only be loaded on index.html")
            page_ok = False
        if page == "index.html" and "leaflet" not in html.lower():
            print("FAIL index.html: missing homepage interactive map Leaflet dependency")
            page_ok = False
        if page_ok:
            print(f"PASS checked {page}")
        else:
            ok = False
    return ok


def check_public_nav():
    nav = read(os.path.join("js", "navFooter.js"))
    ok = True
    for href in ("member.html", "member-profile.html", "member-admin.html", "surveys.html", "./admin.html", "['admin.html'"):
        if href in nav:
            print(f"FAIL navFooter.js still links {href}")
            ok = False
    for token in ("theme-toggle", "切換深淺色主題", "initBorderDraw", "nav-border-svg"):
        if token in nav:
            print(f"FAIL navFooter.js still contains legacy token {token}")
            ok = False
    if ok:
        print("PASS nav/footer public links")
    return ok


def check_js_syntax():
    ok = True
    for root, _, files in os.walk("js"):
        for name in files:
            if not name.endswith(".js"):
                continue
            path = os.path.join(root, name)
            result = subprocess.run(["node", "--check", path], capture_output=True, text=True)
            if result.returncode != 0:
                print(f"FAIL syntax {path}")
                print(result.stderr)
                ok = False
    if ok:
        print("PASS js syntax")
    return ok


if __name__ == "__main__":
    results = [
        check_removed_backend(),
        check_html_assets(),
        check_public_nav(),
        check_js_syntax(),
    ]
    if all(results):
        print("All v2.0 refactor checks passed.")
        sys.exit(0)
    sys.exit(1)
