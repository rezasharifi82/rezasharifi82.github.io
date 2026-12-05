# mrsharifi.me — editorial engineering

Personal academic and engineering site of **Mohammadreza Sharifi** (Reza).
Static, hand-written HTML/CSS/JS on GitHub Pages. No build step, no framework, no tracking.

- **Domain:** https://mrsharifi.me (HTTPS enforced)
- **Repo:** github.com/rezasharifi82/rezasharifi82.github.io
- **Validator:** `python3 scripts/validate_site.py` (also runs in CI)

---

## 1. What this redesign is

A researcher's site should read like a well-set journal, not a SaaS landing page.
The redesign keeps the navy/ivory identity and the real content, and removes the
card-grid grammar, modal duplicates, aphorism section leads, stat strips, quotes
image, logo-animation showcase, and the ten-link navbar.

**Information architecture**

```
Home  /
├── Publications  /publications.html
│   ├── GSTDS                  /publications/gstds.html
│   ├── Entity resolution      /publications/entity-resolution.html
│   ├── Gateways               /publications/gateways.html
│   │   └── Paper & slides     /papers/netbird-rl.html
│   ├── COC-IA                 /publications/coc-ia.html
│   ├── SALN                   /publications/saln.html
│   └── Energy (co-author)     /publications/energy.html
├── Writing  /blog/index.html
│   ├── Governing LLM Agents   /blog/posts/2026-12-11-governing-llm-agents.html
│   ├── Learning What You Need /blog/posts/2026-12-04-learning-what-you-need.html
│   └── Gateways Are a Set     /blog/posts/2026-11-27-gateways-are-a-set.html
├── About  /about.html          (absorbs gallery, hobbies, jokes, social)
├── CV  /cv.html                (HTML + PDF + LaTeX)
├── News archive  /news.html    (linked, not in navbar)
└── 404  /404.html
```

Navbar = wordmark (Home) + **Publications · Writing · About · CV** + theme toggle.
Deleted URLs stay alive as noindex redirect stubs: `gallery.html`, `hobbies.html`,
`jokes.html`, `social.html` → the relevant section of `/about.html`.

---

## 2. Design system

### Colour tokens (`css/style.css`)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#FAF7F1` | `#0E1621` | page ground |
| `--paper-raised` | `#F1EBDD` | `#16202E` | code, details |
| `--ink` | `#172B45` | `#E6E2D8` | text, rules |
| `--ink-muted` | `#46566B` | `#A8B3C1` | metadata (≥ 4.5:1 on paper) |
| `--hairline` | `#D8D0C0` | `#29374A` | rules |
| `--mark` | `#B4431A` | `#E08A63` | eyebrow / hover accent only |

One navy (`#172B45`). **No gradients.** No shadows beyond a 1px hairline.
Dark mode is `prefers-color-scheme` by default with a persisted manual toggle
(`localStorage`).

### Typography

Two self-hosted families only: **Newsreader** (display + body) and **IBM Plex Mono**
(metadata, labels, code, BibTeX). Six `.woff2` files (latin + latin-ext), `font-display: swap`,
and the two above-the-fold files are preloaded. Google Fonts CDN is not used.

Scale (fluid): body `clamp(1.05rem, .96rem + .35vw, 1.19rem)` · h1 `clamp(2.4rem,5vw,3.6rem)` ·
h2 `clamp(1.5rem,2.6vw,2rem)` · eyebrow `0.76rem` mono, `letter-spacing .12em`, uppercase.
Body line-height 1.65, headings 1.15, measure 65ch, container 1040px.

### Components

Publication rows (not cards) with year gutter, `[DOI] [arXiv] [PDF] [Code] [BibTeX]`,
and native `<details>` for abstract/BibTeX. News as date+sentence lines. A single
primary email button plus a mono profile row. Photos only on About, each with a real
caption. Monogram appears on the navbar (24px, `aria-hidden`) and once on About.

### Motion budget

Only link/colour transitions (160ms), one 300ms fade-up on section entry
(IntersectionObserver, once), and interactive states. No preloader, canvas, stagger,
scroll-progress, or hover-lift. All disabled under `prefers-reduced-motion`.

---

## 3. SEO / AEO / LLM layer

Every page carries: charset, viewport, unique `<title>`, unique 120–160-char
description, canonical, `robots` (`index, follow, max-image-preview:large, max-snippet:-1`),
theme-color, Open Graph (incl. `og:image:alt`), Twitter card, RSS autodiscovery,
and **exactly one** JSON-LD `@graph` (Person + WebSite + page node + BreadcrumbList).

- **Home:** ProfilePage → `#person`.
- **Publication pages:** ScholarlyArticle (DOI/arXiv, `encoding` for PDFs) + Google Scholar
  `citation_*` meta (`citation_title`, `citation_author`, `citation_journal_title` /
  `citation_conference_title`, `citation_doi`, `citation_arxiv_id`, `citation_pdf_url`).
- **Posts:** BlogPosting (headline, datePublished, author, keywords, isPartOf Blog).
- **About / CV / News:** AboutPage / WebPage / CollectionPage + BreadcrumbList.

**robots.txt** explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot,
Claude-User, Claude-SearchBot, PerplexityBot, Perplexity-User, Google-Extended,
Applebot-Extended, CCBot, meta-externalagent, Amazonbot — the owner wants to be cited.
Only `/assets/papers/` is disallowed (keep crawlers on the HTML paper pages).

**AI edition**
- `/llms.txt` — canonical shape: summary, pages, publications, writing, CV/contact, feeds.
- `/llms-full.txt` — the whole site's essential text in one file.
- `/md/` — deliberate markdown mirrors (`md/index.md`, `about.md`, `publications.md`,
  `cv.md`, `writing.md`, `md/blog/*.md`, `md/publications/*.md`). Out of the HTML sitemap.
- `/{indexnow-key}.txt` — IndexNow key for Bing/Seznam.

**Plumbing:** `sitemap.xml` lists only indexable 200 pages (no stubs, no 404, no PDFs);
`rss.xml` carries `<category>` tags; `site.webmanifest` matches the palette.

**Analytics:** the old GTM/gtag hybrid was removed. The site ships **no analytics by
default** (privacy-first, zero third-party JS). To add privacy-friendly counting, insert a
single deferred GoatCounter/Plausible script in `head()` and document it here.

---

## 4. Performance & accessibility budgets (measured)

| Metric | Budget | Measured |
|---|---|---|
| CSS (`style.css` + `print.css`) | ≤ 40 KB | **25,580 B** |
| JS (`js/main.js`) | ≤ 20 KB | **5,352 B** |
| Font files | ≤ 6 | **6** |
| Gradients | 0 | **0** |
| `data-detail-*` | 0 | **0** |
| Third-party font/analytics requests | 0 | **0** |
| HTML pages | — | **21** |
| Sitemap URLs | — | **16** |
| OG images | 1200×630 | **1200×630** |

Accessibility: WCAG 2.2 AA intent — contrast-checked muted text, visible `:focus-visible`
outline, skip link, semantic landmarks, labelled theme toggle, `alt` on every meaningful
image (monogram `aria-hidden`), native `<details>` disclosure, full no-JS readability,
`prefers-reduced-motion` honored. Print stylesheet tuned for the CV.

> Lighthouse could not be run in the build environment (no headless Chrome available).
> Re-run `npx lighthouse https://mrsharifi.me --view` after deploy for the four scores.

---

## 5. Before → after

| Page | Before | After |
|---|---|---|
| Home | 13 sections, canvas hero, stat strip, quotes, logo showcase, modals | 5 blocks: hero, news, selected papers, writing, contact |
| Publications | cards + hidden modal duplicates | hairline rows, real `<details>`, tag filter (`?tag=`), scholar meta |
| Publication pages | 12-line stubs | canonical citable pages with abstract, figure, BibTeX, citation_* |
| Paper page | 5 MB PDF auto-embeds | downloads first, viewers behind a click |
| Writing | feature cards | dense year list; posts keep prose, add BlogPosting + per-post OG |
| About | separate gallery/hobbies/social pages | one page: bio, timeline, off-the-clock, photos, colophon, contact |
| CV | HTML page | two-column + print stylesheet + PDF/LaTeX/copy-as-text, PDF rebuilt from LaTeX |
| News | card timeline | chronological archive, linked not in navbar |
| Deleted pages | live destinations | noindex redirect stubs, out of sitemap |
| Machine layer | partial | one schema graph, citation meta, robots AI policy, llms.txt/full, md mirrors |

---

## 6. Anti-slop checklist (§8)

- [x] Navbar = 5 destinations (Home + 4); no Jokes/Gallery/Hobbies/Social.
- [x] Home = 5 blocks; no stat strip, quotes, placeholders, logo showcase, social grid.
- [x] Zero `data-detail-*`; zero “Details →” on static text.
- [x] Zero aphorism section leads; zero emoji; zero gradients; one navy; two families; colophon true.
- [x] No content only in JS; disclosures are native `<details>`; each fact once per page.
- [x] Every image has alt + dimensions; no text-as-image; figures captioned.
- [x] Unique title/description/canonical/OG/Twitter/og:image:alt per page; ProfilePage / ScholarlyArticle + citation_* / BlogPosting / BreadcrumbList; exactly one JSON-LD.
- [x] robots AI list; llms.txt + llms-full.txt; /md/ mirrors; stubs noindex + out of sitemap.
- [x] RSS autodiscovery on all pages; accurate sitemap; no analytics (documented).
- [x] Budgets met (see §4); no-JS + keyboard walkthrough; reduced motion; persisted theme.
- [x] CV print matches the PDF; old URLs resolve; internal links 200; validator green.

---

## 7. Validate & publish

```bash
python3 scripts/validate_site.py      # deterministic checks (also CI)
```

CI: `.github/workflows/validate.yml` runs the validator on push/PR to `main`.
Deploy is GitHub Pages from `main` (`.nojekyll`, `CNAME` = `mrsharifi.me`).
After deploy: request indexing in Google Search Console and Bing Webmaster Tools,
submit `https://mrsharifi.me/sitemap.xml` and the IndexNow key.

---

## 8. Known TODOs (never invented)

- `COC-IA` and `Gateways` DOIs are pending indexing; pages show “DOI pending.”
- `Energy` paper is co-authored (second author); its Civilica record is linked.
- Two `<!-- TODO(reza): ... -->` comments in blog posts mark optional claims
  (gateways improvement number; COC-IA multimodal example).
- Lighthouse not run here (no Chrome); run after deploy.

---

## 9. Repository map

```
css/style.css        design tokens, typography, components, dark mode
css/print.css        print layout (CV-tuned)
js/main.js           theme toggle, fade-up, BibTeX copy, CV copy, PDF lazy-load, tag filter
assets/fonts/        6 self-hosted woff2 (Newsreader + IBM Plex Mono)
assets/profile.*     jpg + webp + avif portrait
assets/og/           per-post 1200×630 social cards
assets/cv.pdf|.tex   CV (PDF rebuilt from the LaTeX source)
scripts/validate_site.py   CI + local validator
llms.txt llms-full.txt md/ AI-readable layer
sitemap.xml rss.xml robots.txt site.webmanifest
```
