<div align="center">
  <img src="assets/logo-coloring-animation.gif" alt="The Quiet Gesture — White-to-Navy Calligraphic Logo Coloring Animation" width="180" height="180" />
  <h1>Mohammadreza Sharifi</h1>
  <p><strong>Personal Academic &amp; Engineering Website · <a href="https://mrsharifi.me/">https://mrsharifi.me</a></strong></p>
  <p>
    <a href="https://mrsharifi.me/">Home</a> ·
    <a href="https://mrsharifi.me/publications.html">Publications</a> ·
    <a href="https://mrsharifi.me/papers/netbird-rl.html">ICCKE 2026 Paper &amp; Slides</a> ·
    <a href="https://mrsharifi.me/blog/index.html">Blog</a> ·
    <a href="https://mrsharifi.me/gallery.html">Gallery</a> ·
    <a href="https://mrsharifi.me/about.html">About</a> ·
    <a href="https://mrsharifi.me/rss.xml">RSS</a> ·
    <a href="https://mrsharifi.me/sitemap.xml">Sitemap</a>
  </p>
</div>

---

## Visual Identity & Loading Animation

The site uses an original minimalist calligraphic mark — **The Quiet Gesture** — constructed as a single continuous angled-nib stroke in **Deep Navy (`#172B45`)** and **Antique Ivory (`#F1EBDD`)**. The symbol is abstract and intentionally separate from the typographic wordmark **Mohammadreza Sharifi**.

| Primary Mark (Navy on Ivory) | Transparent Vector Mark | White-to-Navy Loading Animation | Social Preview (`1200×630`) |
| :---: | :---: | :---: | :---: |
| <img src="assets/gallery/personal-identity-mark.png" alt="Personal Identity Mark" width="140" /> | <img src="assets/logo-symbol.svg" alt="Transparent Symbol SVG" width="140" /> | <img src="assets/logo-coloring-animation.gif" alt="White-to-Navy Coloring Loader" width="140" /> | <img src="assets/og-image.png" alt="Open Graph Image" width="220" /> |

### How the Loading Animation Works
- **Preloader (`js/main.js` + `css/style.css`):** On page load, `.page-loader` displays the calligraphic symbol in pure white (`#FFFFFF`) and smoothly colors it along the pen path into deep navy (`#172B45`, or `#F1EBDD` in dark mode) via an SVG `<mask>` `stroke-dashoffset` sweep (`1.05s`), then fades out.
- **Interactive Stage on Homepage (`index.html#identity`):** Visitors can inspect the mark and replay the white-to-navy stroke coloring animation anytime via the **Replay coloring animation** control.
- **Accessibility:** Automatically disabled when `prefers-reduced-motion: reduce` is enabled; all page content remains in the initial HTML response for progressive enhancement and search indexing.

### Color Palette
| Role | Hex | Usage |
| :--- | :--- | :--- |
| **Deep Navy** | `#172B45` | Primary ink, navbar mark, loader fill |
| **Antique Ivory** | `#F1EBDD` | Primary paper ground, identity stage, OG background |
| **Slate Navy** | `#34475C` | Secondary metadata and body accents |
| **Muted Parchment** | `#C8BFAE` | Hairlines and editorial dividers |

---

## Publications & Featured Research

- **Publications Index:** [`publications.html`](publications.html) — Filterable by topic (`#data-selection`, `#llm-agents`, `#deep-rl`, `#entity-resolution`), with expandable abstracts and one-click BibTeX copy.
- **Dedicated Paper & Notes Page:** [`papers/netbird-rl.html`](papers/netbird-rl.html) — *Gateways Are a Set, Not a Vector: Permutation-Equivariant Reinforcement Learning for SLA-Differentiated Overlay Traffic Engineering* (IEEE ICCKE 2026), featuring:
  - Full abstract & research notes
  - Direct download & lazy-loaded inline preview of [`short_conf_paper.pdf`](assets/papers/netbird-rl/short_conf_paper.pdf) (1.4 MB)
  - Direct download & lazy-loaded inline preview of [`presentation.pdf`](assets/papers/netbird-rl/presentation.pdf) (3.8 MB)
  - Companion engineering post: [`blog/posts/2026-11-27-gateways-are-a-set.html`](blog/posts/2026-11-27-gateways-are-a-set.html)

---

## Repository Architecture

```text
.
├── .github/workflows/validate.yml   # Deterministic CI checks on push & PR
├── .well-known/security.txt         # Security contact metadata
├── CNAME                            # Custom domain: mrsharifi.me
├── .nojekyll                        # Bypass Jekyll on GitHub Pages
├── index.html                       # Homepage (Hero, Experience, Identity, Contact)
├── about.html                       # Academic background & CV overview
├── publications.html                # Peer-reviewed publications + BibTeX
├── news.html                        # Research & career timeline
├── gallery.html                     # Portraits, identity mark, and paper figures (with lightbox)
├── hobbies.html                     # Personal interests
├── jokes.html                       # Math & engineering humor
├── social.html                      # Academic profiles & contact channels
├── 404.html                         # Custom error page (noindex)
├── papers/
│   └── netbird-rl.html              # IEEE ICCKE 2026 paper, slides & notes
├── blog/
│   ├── index.html                   # Writing archive
│   └── posts/                       # Technical articles with BlogPosting JSON-LD & breadcrumbs
├── assets/
│   ├── logo-symbol.svg              # Master calligraphic vector symbol
│   ├── logo-coloring-animation.gif  # White-to-navy stroke coloring animation (for docs/previews)
│   ├── favicon.svg / .ico / .png    # Multi-size favicons & PWA icons
│   ├── og-image.png                 # 1200×630 social share card
│   ├── papers/netbird-rl/           # short_conf_paper.pdf & presentation.pdf
│   ├── gallery/                     # Gallery images including personal-identity-mark.png
│   └── blog/                        # Article figures
├── css/style.css                    # Design tokens, light/dark themes, loader & responsive layout
├── js/main.js                       # Theme toggle, canvas, loader, navbar mark, BibTeX & lightbox
├── scripts/validate_site.py         # Local & CI validator
├── robots.txt                       # Crawl rules + canonical sitemap pointer
├── sitemap.xml                      # Canonical https://mrsharifi.me/ URLs
├── rss.xml                          # RSS 2.0 + Atom self-link feed
├── site.webmanifest                 # Web app manifest
└── llms.txt                         # Structured site overview for LLM discovery
```

---

## SEO, Accessibility & Automated QA

- **Canonical Domain:** Every indexable page uses self-referencing `https://mrsharifi.me/...` canonical URLs, Open Graph, and Twitter/X `summary_large_image` metadata.
- **Structured Data (JSON-LD):** `WebSite` & `Person` (`index.html`), `ScholarlyArticle` (`publications.html`, `papers/netbird-rl.html`), `BlogPosting` (`blog/posts/*.html`), and `BreadcrumbList` on deeper pages.
- **Accessibility:** Skip-to-content links, semantic landmarks (`<nav>`, `<main>`, `<article>`, `<footer>`), `:focus-visible` keyboard outlines, explicit image dimensions & `alt` text, and `prefers-reduced-motion` support.
- **Deterministic Validation:** Run locally before pushing, or automatically via GitHub Actions ([`.github/workflows/validate.yml`](.github/workflows/validate.yml)):

```bash
python3 scripts/validate_site.py
```

Checks valid XML (`sitemap.xml`, `rss.xml`), valid JSON (`site.webmanifest`, JSON-LD), zero obsolete domain references, unique titles/canonicals, single `<h1>` per page, and zero broken local links or missing assets.
