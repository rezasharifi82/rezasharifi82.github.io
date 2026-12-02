#!/usr/bin/env python3
"""Deterministic local and CI validation for mrsharifi.me static site."""

from __future__ import annotations
import glob
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

ORIGIN = "https://mrsharifi.me"
ERRORS = []


def err(msg: str) -> None:
    ERRORS.append(msg)


def check_xml(path: str) -> ET.Element | None:
    try:
        return ET.parse(path).getroot()
    except ET.ParseError as exc:
        err(f"Invalid XML in {path}: {exc}")
        return None


def check_json_file(path: str) -> None:
    try:
        with open(path, encoding="utf-8") as fh:
            json.load(fh)
    except Exception as exc:
        err(f"Invalid JSON in {path}: {exc}")


def main() -> int:
    # 1. CNAME
    if not os.path.exists("CNAME"):
        err("Missing CNAME file")
    else:
        with open("CNAME", encoding="utf-8") as fh:
            if fh.read().strip() != "mrsharifi.me":
                err("CNAME does not equal mrsharifi.me")

    # 2. robots.txt
    if not os.path.exists("robots.txt"):
        err("Missing robots.txt")
    else:
        with open("robots.txt", encoding="utf-8") as fh:
            robots = fh.read()
        if f"Sitemap: {ORIGIN}/sitemap.xml" not in robots:
            err("robots.txt missing canonical Sitemap directive")
        if "rezasharifi82.github.io" in robots or "http://mrsharifi.me" in robots:
            err("robots.txt contains obsolete domain reference")

    # 3. sitemap.xml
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
            rel = loc[len(ORIGIN) + 1 :] or "index.html"
            if rel == "404.html":
                err("404.html must not appear in sitemap.xml")
            if not os.path.exists(rel):
                err(f"sitemap.xml URL does not exist locally: {loc} -> {rel}")

    # 4. rss.xml
    rss_root = check_xml("rss.xml")
    if rss_root is not None:
        with open("rss.xml", encoding="utf-8") as fh:
            rss_txt = fh.read()
        if "rezasharifi82.github.io" in rss_txt or "http://mrsharifi.me" in rss_txt:
            err("rss.xml contains obsolete domain reference")

    # 5. site.webmanifest
    if os.path.exists("site.webmanifest"):
        check_json_file("site.webmanifest")

    # 6. HTML files
    titles = {}
    canonicals = {}
    html_files = sorted(glob.glob("**/*.html", recursive=True))
    for f in html_files:
        with open(f, encoding="utf-8") as fh:
            c = fh.read()

        if "rezasharifi82.github.io" in c or "http://mrsharifi.me" in c:
            err(f"Obsolete domain reference in {f}")

        # JSON-LD
        for idx, j in enumerate(
            re.findall(r'<script\s+type="application/ld\+json">(.*?)</script>', c, re.S)
        ):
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

        if f == "404.html":
            if 'content="noindex"' not in c:
                err("404.html should have meta robots noindex")
        else:
            # Meta description
            d_m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', c)
            if not d_m or not d_m.group(1).strip():
                err(f"Missing meta description in {f}")

            # Canonical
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
        f"VALIDATION PASSED: {len(html_files)} HTML files, sitemap.xml, rss.xml, robots.txt, JSON-LD, and all local assets verified."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
