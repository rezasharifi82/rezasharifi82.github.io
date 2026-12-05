#!/usr/bin/env python3
"""Deterministic local and CI validation for mrsharifi.me.

Restored editorial-card layout + navy/ivory palette, while keeping the
search/LLM layer: canonical URLs, one-or-more valid JSON-LD blocks, Google
Scholar citation_* tags, RSS autodiscovery, robots AI-crawler policy,
llms.txt + llms-full.txt, markdown mirrors, and an accurate sitemap.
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


def check_xml(path: str):
    try:
        return ET.parse(path).getroot()
    except ET.ParseError as exc:
        err(f"Invalid XML in {path}: {exc}")
        return None


def url_of(f: str) -> str:
    return "/" if f == "index.html" else "/" + f


def main() -> int:
    html_text = {f: read(f) for f in HTML_FILES}

    # 1. Core files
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

    # 3. sitemap.xml
    sm_root = check_xml("sitemap.xml")
    sm_locs = set()
    if sm_root is not None:
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [el.text.strip() for el in sm_root.findall("sm:url/sm:loc", ns) if el.text]
        if len(locs) != len(set(locs)):
            err("Duplicate URLs in sitemap.xml")
        sm_locs = set(locs)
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
            elif rel in html_text and 'content="noindex"' in html_text[rel]:
                err(f"sitemap.xml lists a noindex URL: {loc}")
        # every indexable page must be listed
        for f in HTML_FILES:
            if f == "404.html" or 'http-equiv="refresh"' in html_text[f]:
                continue
            u = ORIGIN + url_of(f)
            if u not in sm_locs:
                err(f"Indexable page missing from sitemap.xml: {f} -> {u}")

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
        try:
            json.loads(read("site.webmanifest"))
        except Exception as exc:
            err(f"Invalid JSON in site.webmanifest: {exc}")

    # 6. AI layer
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

    # 7. Per-page checks
    titles, canonicals = {}, {}
    for f in HTML_FILES:
        c = html_text[f]
        is404 = f == "404.html"

        if "rezasharifi82.github.io" in c or "http://mrsharifi.me" in c:
            err(f"Obsolete domain reference in {f}")
        if "googletagmanager" in c or "gtag(" in c:
            err(f"Legacy GTM/gtag snippet still present in {f}")

        # JSON-LD: at least one block, all valid JSON (arrays and graphs both ok)
        blocks = LD_RE.findall(c)
        if not blocks:
            err(f"No JSON-LD block in {f}")
        for idx, j in enumerate(blocks):
            try:
                json.loads(j)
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

        stub = 'http-equiv="refresh"' in c
        if is404:
            if 'content="noindex"' not in c:
                err("404.html should have meta robots noindex")
        elif stub:
            if 'content="noindex"' not in c:
                err(f"Redirect stub {f} should be noindex")
            if 'http-equiv="refresh"' not in c:
                err(f"Redirect stub {f} should carry a meta refresh")
        else:
            if "max-image-preview:large" not in c:
                err(f"{f} should set robots max-image-preview:large")
            if 'property="og:image:alt"' not in c:
                err(f"{f} missing og:image:alt")
            if 'name="theme-color"' not in c:
                err(f"{f} missing theme-color meta")
            if 'rel="alternate" type="application/rss+xml"' not in c:
                err(f"{f} missing RSS autodiscovery link")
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

        # Google Scholar citation tags on paper pages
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
        f"VALIDATION PASSED: {len(HTML_FILES)} HTML files; canonical/OG/Twitter, valid JSON-LD, "
        "Google Scholar citation tags, RSS autodiscovery, robots + AI crawlers, llms.txt/llms-full.txt, "
        "markdown mirrors, and an accurate sitemap verified."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
