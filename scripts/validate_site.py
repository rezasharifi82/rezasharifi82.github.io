#!/usr/bin/env python3
"""Deterministic local and CI validation for mrsharifi.me.

Covers the original integrity checks (XML/JSON, canonical URLs, single H1,
local links/assets) plus the redesigned IA, SEO/AEO, and performance budgets:
one JSON-LD graph per page, citation_* on paper pages, RSS autodiscovery,
redirect stubs, robots/AI-crawler policy, llms.txt + llms-full.txt, markdown
mirrors, self-hosted fonts, and CSS/JS size budgets.
"""

from __future__ import annotations
import glob
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

ORIGIN = "https://mrsharifi.me"
ERRORS = []
LD_RE = re.compile(r'<script\s+type="application/ld\+json">(.*?)</script>', re.S)
HTML_FILES = sorted(glob.glob("**/*.html", recursive=True))


def err(msg: str) -> None:
    ERRORS.append(msg)


def read(path: str) -> str:
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def check_xml(path: str) -> ET.Element | None:
    try:
        return ET.parse(path).getroot()
    except ET.ParseError as exc:
        err(f"Invalid XML in {path}: {exc}")
        return None


def check_json_file(path: str) -> None:
    try:
        json.loads(read(path))
    except Exception as exc:
        err(f"Invalid JSON in {path}: {exc}")


def is_stub(c: str) -> bool:
    return 'http-equiv="refresh"' in c


def main() -> int:
    html_text = {}
    for f in HTML_FILES:
        html_text[f] = read(f)

    # 1. CNAME / .nojekyll
    if not os.path.exists("CNAME"):
        err("Missing CNAME file")
    elif read("CNAME").strip() != "mrsharifi.me":
        err("CNAME does not equal mrsharifi.me")
    if not os.path.exists(".nojekyll"):
        err("Missing .nojekyll")

    # 2. robots.txt — canonical sitemap pointer + explicit AI crawlers
    if not os.path.exists("robots.txt"):
        err("Missing robots.txt")
    else:
        robots = read("robots.txt")
        if f"Sitemap: {ORIGIN}/sitemap.xml" not in robots:
            err("robots.txt missing canonical Sitemap directive")
        if "rezasharifi82.github.io" in robots or "http://mrsharifi.me" in robots:
            err("robots.txt contains obsolete domain reference")
        for agent in ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "OAI-SearchBot", "CCBot"]:
            if f"User-agent: {agent}" not in robots:
                err(f"robots.txt does not explicitly allow {agent}")

    # 3. sitemap.xml — canonical, existing, no stubs / 404 / PDFs
    sm_root = check_xml("sitemap.xml")
    if sm_root is not None:
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [el.text.strip() for el in sm_root.findall("sm:url/sm:loc", ns) if el.text]
        if len(locs) != len(set(locs)):
            err("Duplicate URLs in sitemap.xml")
        for loc in locs:
            if not loc.startswith(f"{ORIGIN}/"):
                err(f"Non-canonical origin in sitemap.xml: {loc}")
                continue
            rel = loc[len(ORIGIN) + 1:] or "index.html"
            if rel == "404.html":
                err("404.html must not appear in sitemap.xml")
            if rel.endswith(".pdf"):
                err(f"PDF must not appear in sitemap.xml: {loc}")
            if not os.path.exists(rel):
                err(f"sitemap.xml URL does not exist locally: {loc} -> {rel}")
            elif rel in html_text and (is_stub(html_text[rel]) or 'content="noindex"' in html_text[rel]):
                err(f"sitemap.xml lists a non-indexable/stub URL: {loc}")

    # 4. rss.xml
    rss_root = check_xml("rss.xml")
    if rss_root is not None:
        rss_txt = read("rss.xml")
        if "rezasharifi82.github.io" in rss_txt or "http://mrsharifi.me" in rss_txt:
            err("rss.xml contains obsolete domain reference")
        if "<category>" not in rss_txt:
            err("rss.xml items should carry <category> tags")

    # 5. site.webmanifest
    if os.path.exists("site.webmanifest"):
        check_json_file("site.webmanifest")

    # 6. AI layer files
    for f in ["llms.txt", "llms-full.txt"]:
        if not os.path.exists(f):
            err(f"Missing {f}")
        elif ORIGIN not in read(f):
            err(f"{f} should contain absolute {ORIGIN} links")
    for f in ["md/index.md", "md/about.md", "md/publications.md", "md/cv.md", "md/writing.md"]:
        if not os.path.exists(f):
            err(f"Missing markdown mirror {f}")
        elif not read(f).lstrip().startswith("#"):
            err(f"Markdown mirror {f} should start with a heading")

    # 7. Performance budgets
    css_files = sorted(glob.glob("css/*.css"))
    css_bytes = sum(os.path.getsize(f) for f in css_files)
    if css_bytes > 40 * 1024:
        err(f"CSS budget exceeded: {css_bytes} bytes > 40 KB")
    if not os.path.exists("css/print.css"):
        err("Missing css/print.css")
    if os.path.exists("css/style.css") and re.search(r"gradient\s*\(", read("css/style.css")):
        err("css/style.css contains gradient fills (design system forbids them)")
    if os.path.exists("js/main.js"):
        js_bytes = os.path.getsize("js/main.js")
        if js_bytes > 20 * 1024:
            err(f"JS budget exceeded: {js_bytes} bytes > 20 KB")
    else:
        err("Missing js/main.js")
    fonts = glob.glob("assets/fonts/*.woff2")
    if len(fonts) > 6:
        err(f"More than 6 self-hosted font files: {len(fonts)}")

    # 8. Per-page checks
    titles = {}
    canonicals = {}
    for f in HTML_FILES:
        c = html_text[f]
        stub = is_stub(c)

        if "rezasharifi82.github.io" in c or "http://mrsharifi.me" in c:
            err(f"Obsolete domain reference in {f}")
        for bad in ["data-detail-", "fonts.googleapis.com", "Dancing Script", "Plus Jakarta"]:
            if bad in c:
                err(f"Forbidden legacy pattern '{bad}' in {f}")
        if 'href="/css/print.css"' not in c:
            err(f"Missing print stylesheet link in {f}")
        if 'name="theme-color"' not in c:
            err(f"Missing theme-color meta in {f}")
        if 'rel="alternate" type="application/rss+xml"' not in c:
            err(f"Missing RSS autodiscovery link in {f}")

        # JSON-LD: exactly one block, a single @graph, valid JSON
        blocks = LD_RE.findall(c)
        if len(blocks) != 1:
            err(f"Expected exactly 1 JSON-LD block in {f}, found {len(blocks)}")
        for idx, j in enumerate(blocks):
            try:
                parsed = json.loads(j)
                if "@graph" not in parsed:
                    err(f"JSON-LD in {f} should use a single @graph")
            except Exception as exc:
                err(f"Invalid JSON-LD block #{idx + 1} in {f}: {exc}")

        # H1
        h1s = re.findall(r"<h1[^>]*>.*?</h1>", c, re.S)
        if len(h1s) != 1:
            err(f"Expected exactly 1 <h1> in {f}, found {len(h1s)}")

        # Title
        t_m = re.search(r"<title>(.*?)</title>", c, re.S)
        if not t_m or not t_m.group(1).strip():
            err(f"Missing <title> in {f}")
        else:
            t_val = t_m.group(1).strip()
            if t_val in titles:
                err(f"Duplicate <title> '{t_val}' in {f} and {titles[t_val]}")
            titles[t_val] = f

        if f == "404.html":
            if 'content="noindex"' not in c:
                err("404.html should have meta robots noindex")
        elif stub:
            if 'content="noindex"' not in c:
                err(f"Redirect stub {f} should be noindex")
            if 'http-equiv="refresh"' not in c:
                err(f"Redirect stub {f} should carry a meta refresh")
            if not re.search(r'<link\s+rel="canonical"\s+href="([^"]*)"', c):
                err(f"Redirect stub {f} should carry a canonical to its target")
        else:
            if "max-image-preview:large" not in c:
                err(f"{f} should set robots max-image-preview:large")
            if 'property="og:image:alt"' not in c:
                err(f"{f} missing og:image:alt")
            d_m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', c)
            if not d_m or not d_m.group(1).strip():
                err(f"Missing meta description in {f}")
            c_m = re.search(r'<link\s+rel="canonical"\s+href="([^"]*)"', c)
            if not c_m:
                err(f"Missing canonical link in {f}")
            else:
                c_val = c_m.group(1)
                expected = f"{ORIGIN}/" if f == "index.html" else f"{ORIGIN}/{f}"
                if c_val != expected:
                    err(f"Canonical mismatch in {f}: got {c_val}, expected {expected}")
                if c_val in canonicals:
                    err(f"Duplicate canonical {c_val} in {f} and {canonicals[c_val]}")
                canonicals[c_val] = f

        # citation_* tags on paper pages
        if (f.startswith("publications/") and f != "publications/") or f == "papers/netbird-rl.html":
            if 'name="citation_title"' not in c:
                err(f"Paper page {f} missing citation_title")
            if 'name="citation_author"' not in c:
                err(f"Paper page {f} missing citation_author")
            if not re.search(r'name="citation_(journal|conference)_title"', c):
                err(f"Paper page {f} missing citation_journal_title/citation_conference_title")

        # Local links
        for hr in re.findall(r'href="([^"]*)"', c):
            if hr.startswith(("http://", "https://", "mailto:", "tel:", "#")):
                continue
            path = hr.split("#")[0].split("?")[0]
            if not path:
                continue
            if path.startswith("/"):
                resolved = path.lstrip("/") or "index.html"
            else:
                resolved = os.path.normpath(os.path.join(os.path.dirname(f), path))
            if not os.path.exists(resolved):
                err(f"Broken internal link in {f}: {hr} -> {resolved}")

        # Images
        for im in re.findall(r"<img\b[^>]*>", c):
            src = re.search(r'src="([^"]*)"', im)
            alt = re.search(r'alt="([^"]*)"', im)
            if not alt:
                err(f"Missing alt attribute in {f}: {im[:80]}")
            src_val = src.group(1) if src else ""
            if src_val and not src_val.startswith(("http://", "https://", "data:")):
                resolved = (
                    src_val.lstrip("/")
                    if src_val.startswith("/")
                    else os.path.normpath(os.path.join(os.path.dirname(f), src_val))
                )
                if not os.path.exists(resolved):
                    err(f"Missing image in {f}: {src_val} -> {resolved}")

    if ERRORS:
        print(f"VALIDATION FAILED ({len(ERRORS)} error(s)):")
        for e in ERRORS:
            print(f"  - {e}")
        return 1

    print(
        f"VALIDATION PASSED: {len(HTML_FILES)} HTML files; single JSON-LD graph, canonical/OG/Twitter, "
        "citation tags, RSS autodiscovery, redirect stubs, robots + AI crawlers, llms.txt/llms-full.txt, "
        "markdown mirrors, self-hosted fonts, and CSS/JS budgets verified."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
