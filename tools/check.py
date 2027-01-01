#!/usr/bin/env python3
"""Static checks for the portfolio. Runs locally and in CI, stdlib only."""

import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_ROOT = ROOT / ".cloudflare" / "output" / "v1" / "workers" / "default" / "assets"
SITE = "https://www.djaleloukid.com/"
ROUTES = {
    "index.html": "",
    "ar/index.html": "ar/",
    "cv/index.html": "cv/",
    "ar/cv/index.html": "ar/cv/",
    "publications/index.html": "publications/",
    "ar/publications/index.html": "ar/publications/",
}
VOID = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}


class Balance(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []

    def handle_starttag(self, tag, attrs):
        if tag not in VOID:
            self.stack.append((tag, self.getpos()))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack:
            self.errors.append(f"unexpected </{tag}> at {self.getpos()}")
            return
        opened, position = self.stack.pop()
        if opened != tag:
            self.errors.append(f"expected </{opened}> (opened at {position}) but found </{tag}> at {self.getpos()}")


def local_path(page, reference):
    clean = reference.split("#")[0].split("?")[0]
    if clean.startswith("/"):
        return SITE_ROOT / clean.lstrip("/")
    return page.parent / clean


def main():
    failures = []
    pages = sorted(SITE_ROOT.rglob("*.html"))

    for page in pages:
        text = page.read_text(encoding="utf-8")
        name = page.name

        parser = Balance()
        parser.feed(text)
        parser.close()
        for tag, position in parser.stack:
            failures.append(f"{name}: unclosed <{tag}> opened at {position}")
        failures.extend(f"{name}: {error}" for error in parser.errors)

        if re.search(r'\sstyle="', text):
            failures.append(f"{name}: inline style attribute")
        if "\u2014" in text:
            failures.append(f"{name}: em dash in UI text")

        ids = set(re.findall(r'id="([^"]+)"', text))
        for href in re.findall(r'href="([^"]+)"', text):
            if href.startswith(("http", "mailto", "tel")):
                continue
            if href.startswith("#"):
                if href[1:] not in ids:
                    failures.append(f"{name}: missing fragment target {href}")
            elif not local_path(page, href).exists():
                failures.append(f"{name}: missing local file {href}")

        for src in re.findall(r'src="([^"]+)"', text):
            if src.startswith(("http", "data:")):
                continue
            if not local_path(page, src).exists():
                failures.append(f"{name}: missing local file {src}")

        if len(re.findall(r"<h1\b", text)) != 1:
            failures.append(f"{name}: needs exactly one <h1>")

        canonicals = re.findall(r'<link rel="canonical" href="([^"]+)"', text)
        route = page.relative_to(SITE_ROOT).as_posix()
        expected = SITE + ROUTES.get(route, route)
        if canonicals != [expected]:
            failures.append(f"{name}: canonical should be exactly {expected}, found {canonicals or 'none'}")

        for og_image in re.findall(r'<meta property="og:image" content="([^"]+)"', text):
            if not og_image.startswith("https://"):
                failures.append(f"{name}: og:image must be absolute, found {og_image}")

        for img in re.findall(r"<img\b[^>]*>", text):
            if not re.search(r"\balt\b", img):
                failures.append(f"{name}: img without alt: {img[:70]}")
            if "width=" not in img or "height=" not in img:
                failures.append(f"{name}: img without dimensions: {img[:70]}")

    for sheet in sorted(SITE_ROOT.rglob("*.css")):
        text = sheet.read_text(encoding="utf-8")
        if text.count("{") != text.count("}"):
            failures.append(f"{sheet.name}: unbalanced braces")

    print(f"checked {len(pages)} pages and {len(list(SITE_ROOT.rglob('*.css')))} stylesheets")

    if failures:
        print("\n".join(f"  FAIL {failure}" for failure in failures))
        return 1

    print("all checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
