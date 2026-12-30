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
    if f == "index.html":
        return "/"
    if f == "blog/index.html":
        return "/blog/"
    return "/" + f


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
        if "Disallow: /assets/papers/" not in robots:
            err("robots.txt should disallow /assets/papers/ (HTML paper pages are the canonical unit)")
        if "Content-Signal:" not in robots:
            err("robots.txt missing Content-Signal directive")

    # 3. sitemap.xml
    sm_root = check_xml("sitemap.xml")
    sm_locs = set()
    if sm_root is not None:
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [el.text.strip() for el in sm_root.findall("sm:url/sm:loc", ns) if el.text]
        if len(locs) != len(set(locs)):
            err("Duplicate URLs in sitemap.xml")
        lastmods = sm_root.findall("sm:url/sm:lastmod", ns)
        if len(lastmods) != len(locs):
            err("Every sitemap URL should carry a <lastmod>")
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
        # image sitemap entries must point at existing local files
        img_ns = {"image": "http://www.google.com/schemas/sitemap-image/1.1"}
        for el in sm_root.findall("sm:url/image:image/image:loc", {**ns, **img_ns}):
            iloc = (el.text or "").strip()
            if not iloc.startswith(f"{ORIGIN}/"):
                err(f"Image sitemap entry has non-canonical origin: {iloc}")
                continue
            irel = iloc[len(ORIGIN) + 1:]
            if not os.path.exists(irel):
                err(f"Image sitemap entry does not exist locally: {iloc} -> {irel}")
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
        for u in re.findall(r"<(?:link|guid)>([^<]+)</(?:link|guid)>", rss_txt):
            if not u.startswith("https://"):
                err(f"rss.xml has a non-HTTPS link: {u}")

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
        if "http://mrsharifi.me" in read(f):
            err(f"{f} contains an insecure http:// site URL")
    for f in ["md/index.md", "md/about.md", "md/publications.md", "md/cv.md", "md/writing.md", "md/news.md", "md/papers/netbird-rl.md"]:
        if not os.path.exists(f):
            err(f"Missing markdown mirror {f}")
        elif not read(f).lstrip().startswith("#"):
            err(f"Markdown mirror {f} should start with a heading")
        if "http://mrsharifi.me" in read(f):
            err(f"Markdown mirror {f} contains an insecure http:// site URL")

    for f in [".well-known/api-catalog", ".well-known/agent-card.json", ".well-known/agent-skills/index.json"]:
        if not os.path.exists(f):
            err(f"Missing agent-readiness metadata file {f}")
        else:
            try:
                json.loads(read(f))
            except Exception as exc:
                err(f"Invalid JSON in {f}: {exc}")

    for f in ["publications.bib", "publications.json"]:
        if not os.path.exists(f):
            err(f"Missing machine-readable export {f}")
    if os.path.exists("publications.json"):
        try:
            pubs = json.loads(read("publications.json"))
            if not isinstance(pubs, list) or not pubs:
                err("publications.json should be a non-empty list")
            for idx, pub in enumerate(pubs):
                if not str(pub.get("html", "")).startswith("https://"):
                    err(f"publications.json entry {idx} has a non-HTTPS html URL")
                for key in ("title", "status", "topics", "bibtex"):
                    if not pub.get(key):
                        err(f"publications.json entry {idx} missing {key}")
        except Exception as exc:
            err(f"Invalid JSON in publications.json: {exc}")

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
            md_m = re.search(r'<link\s+rel="alternate"\s+type="text/markdown"\s+href="([^"]*)"', c)
            if not md_m:
                err(f"{f} missing markdown alternate link")
            else:
                md_url = md_m.group(1)
                if not md_url.startswith(f"{ORIGIN}/"):
                    err(f"{f} markdown alternate link has non-canonical origin: {md_url}")
                elif not os.path.exists(md_url[len(ORIGIN) + 1:]):
                    err(f"{f} markdown alternate link missing locally: {md_url}")
            if 'rel="describedby"' not in c:
                err(f"{f} missing describedby link to llms.txt")
            d_m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', c)
            if not d_m or not d_m.group(1).strip():
                err(f"Missing meta description in {f}")
            c_m = re.search(r'<link\s+rel="canonical"\s+href="([^"]*)"', c)
            if not c_m:
                err(f"Missing canonical link in {f}")
            else:
                c_val = c_m.group(1)
                expected = f"{ORIGIN}/" if f == "index.html" else f"{ORIGIN}/blog/" if f == "blog/index.html" else f"{ORIGIN}/{f}"
                if c_val != expected:
                    err(f"Canonical mismatch in {f}: got {c_val}, expected {expected}")
                if c_val in canonicals:
                    err(f"Duplicate canonical {c_val} in {f} and {canonicals[c_val]}")
                canonicals[c_val] = f
                if not c_val.startswith("https://"):
                    err(f"Canonical is not HTTPS in {f}: {c_val}")
                if 'name="keywords"' not in c:
                    err(f"{f} missing meta keywords")
                if 'name="author"' not in c:
                    err(f"{f} missing meta author")
                if 'property="og:type"' not in c:
                    err(f"{f} missing og:type")
                if 'name="twitter:card"' not in c:
                    err(f"{f} missing twitter:card")
                if 'rel="me"' not in c:
                    err(f"{f} missing rel=me identity links")
                o_m = re.search(r'property="og:url"\s+content="([^"]*)"', c)
                if not o_m:
                    err(f"{f} missing og:url")
                elif o_m.group(1) != c_val:
                    err(f"og:url mismatch in {f}: {o_m.group(1)} != {c_val}")
                for label, pat in (("og:image", r'property="og:image"\s+content="([^"]*)"'),
                                   ("twitter:image", r'name="twitter:image"\s+content="([^"]*)"')):
                    m = re.search(pat, c)
                    if not m:
                        err(f"{f} missing {label}")
                    elif not m.group(1).startswith("https://"):
                        err(f"{f} {label} is not HTTPS: {m.group(1)}")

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
        f"VALIDATION PASSED: {len(HTML_FILES)} HTML files; HTTPS canonicals/OG, valid JSON-LD, "
        "Google Scholar citation tags, RSS autodiscovery, robots + AI crawlers, llms.txt/llms-full.txt, "
        "markdown mirrors, and an accurate sitemap verified."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
