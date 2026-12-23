# mrsharifi.me

Personal academic and engineering site of **Mohammadreza Sharifi** (Reza).
Static, hand-written HTML/CSS/JS on GitHub Pages. No build step, no framework.

- **Domain:** https://mrsharifi.me (HTTPS enforced)
- **Validator:** `python3 scripts/validate_site.py` (also runs in CI)

---

## Design — modern editorial, rich content

The site uses the **modern editorial design** (Newsreader + IBM Plex Mono, navy
`#172B45` / ivory `#F1EBDD` / warm paper `#FAF7F1`, hairline rows, one fade-up,
dark mode) enriched with the real material:

- **Home:** hero portrait, news, **experience cards with organisation logos**
  (Padova, GreenWeb/IranServer, Ferdowsi), selected publications **with venue
  logos** (Springer Nature, IEEE, MLKD, Civilica), writing, **hobbies with
  photos**, a dry joke, and contact.
- **Publications:** rows with venue logos, expandable abstracts, tag filter
  (`?tag=`), BibTeX copy, and a news archive.
- **Publication pages:** canonical citable pages with the publisher/conference
  logo, plain-language summary, formal abstract, figure, BibTeX and links.
- **Paper page:** IEEE logo, paper + slide downloads, click-to-load PDF viewers.
- **About:** bio, education/roles/honors timeline, off-the-clock **hobbies with
  photos**, a joke, a **photo strip** (portrait, robot perception, Padova, the MS
  monogram), colophon, contact and social links.
- **CV:** two-column HTML CV, print stylesheet, PDF + LaTeX source, copy-as-text.
- **Social:** a dedicated page of profiles and inboxes with real platform logos
  (GitHub, LinkedIn, X, Telegram, Google Scholar, ORCID, ResearchGate, email).
  The same logos appear in the footer and in the Home/About contact rows.
- **Gallery / hobbies / jokes:** old URLs redirect to the matching About section
  (content lives on Home + About).

Navbar: **Publications · Writing · Social · About · CV** + Home wordmark + theme toggle.

---

## Search / AEO / LLM layer

Every indexable page carries canonical URL, unique title/description, Open Graph
(+ `og:image:alt`), Twitter card, `theme-color`, RSS autodiscovery, and extended
`robots` (`max-image-preview:large, max-snippet:-1`). JSON-LD is present on
every page (Person / WebSite / ScholarlyArticle / BlogPosting / CollectionPage +
BreadcrumbList).

- **Google Scholar:** every publication page and the paper page carry
  `citation_title`, `citation_author`, `citation_journal_title` /
  `citation_conference_title`, `citation_doi`, `citation_arxiv_id`, and
  `citation_pdf_url` where applicable.
- **robots.txt:** explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User,
  ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Perplexity-User,
  Google-Extended, Applebot-Extended, CCBot, meta-externalagent, Amazonbot.
  Paper PDFs are crawlable.
- **`llms.txt`** — curated LLM map of the site (each paper lists status, DOI/arXiv, topics and a BibTeX link).
- **`llms-full.txt`** — the whole site's essential text in one file (papers include status, topics and full BibTeX).
- **`publications.bib`** and **`publications.json`** — every paper's BibTeX, plus a structured JSON record (title, authors, venue, year, status, DOI, arXiv, topics, abstract, BibTeX, HTML/PDF/code URLs), linked from the publications page and `llms.txt`.
- Per-page `<meta name="keywords">`, `citation_keywords`, OG `article:tag`/`article:published_time`, and JSON-LD `keywords` + `creativeWorkStatus` make paper status and topics explicit.
- **`md/`** — markdown mirrors for index, about, publications, cv, writing,
  every post and every paper.
- **IndexNow keys** at `/a9f3c2e7b14d6f08c5a2e9d3b7f1c4a6.txt`,
  `/cc10973b821a4feba5b38b9c3f993b2e.txt`, and
  `/fead4a61900e4bfcb0c3ff379ef497a9.txt` (Bing/Yandex; Google does not use IndexNow).
- **`sitemap.xml`** lists every indexable page (no 404, no stubs, no PDFs) plus
  `image:image` entries for the photos/figures/cards actually shown on each page.
- **`rss.xml`** carries per-item `<category>` tags.

No third-party analytics by default (the old broken GTM/gtag hybrid was removed).

---

## Validate & publish

```bash
python3 scripts/validate_site.py
```

CI (`.github/workflows/validate.yml`) runs on every push/PR to `main`. Deploy is
GitHub Pages from `main` (`.nojekyll`, `CNAME` = mrsharifi.me). After deploy,
request indexing in Google Search Console / Bing Webmaster Tools.

---

## Search Console notes

- **“Page with redirect”** — `http://` → `https://`, `*.github.io` →
  `mrsharifi.me`, and `/blog` → `/blog/` are server-level 301s on GitHub Pages.
  No internal link, sitemap entry, or canonical points at a redirecting URL;
  these are correctly *not* indexed.
- **“Excluded by ‘noindex’ tag”** — `gallery.html`, `hobbies.html`, `jokes.html`
  (meta-refresh stubs to About sections) and `404.html` are intentionally
  `noindex`. They must never be indexed.
- **“Alternate page with proper canonical tag”** for `http://mrsharifi.me/...`,
  `https://mrsharifi.me/index.html`, or extensionless `/about` (GitHub Pages
  also serves `about.html` there) is expected and benign: each variant declares
  the `https://mrsharifi.me/...html` (or `/`) canonical. The blog index follows
  the same convention as the root: canonical + sitemap + internal links use
  `/blog/`, never `/blog/index.html`.
- **“Blocked by robots.txt”** + **“Duplicate without user-selected canonical”**
  for a raw paper PDF are the same intentional choice: `Disallow: /assets/papers/`
  under `User-agent: *` stops Googlebot treating the PDF as a duplicate of the
  HTML paper page (the canonical unit). The AI crawlers keep `Allow: /`, so LLMs
  can still read the PDFs for citation.
- **“Crawled – currently not indexed”** is Google's choice, not a technical
  block: all 17 sitemap URLs return 200 with `index, follow` and a self-match
  canonical. After deploy, use **Request indexing** on those URLs in Search
  Console and resubmit `https://mrsharifi.me/sitemap.xml`; the sitemap carries
  an honest `lastmod` so Google knows to recrawl. Click **Validate fix** for
  the redirect/alternate/blocked rows — they should stay excluded by design.

---

## SEO audit trail — how each change was located and made (2026-12-23)

Diagnosis method for every item below: (1) local validator bijection —
indexable-page canonicals ↔ `sitemap.xml` locs must match exactly; (2) live
probes of every URL variant (`http`/`https`, `www`, `*.github.io`, extensionless
`/about`, `/index.html`, `/blog` vs `/blog/` vs `/blog/index.html`) recording
status + where the canonical points; (3) mapping each Search Console row to the
file(s) causing it; (4) reproducing visual bugs in a real browser before/after.

- **IndexNow (3 keys hosted, Option 1):** `/a9f3c2e7…47a9.txt` originally, then
  `/cc10973b821a4feba5b38b9c3f993b2e.txt`, then
  `/fead4a61900e4bfcb0c3ff379ef497a9.txt` — each file contains only its key.
  Submissions are bulk `POST` JSON `{host, key, keyLocation, urlList}` to
  `https://api.indexnow.org/indexnow` and `https://www.bing.com/indexnow`.
  `200`/`202` = accepted. A `403` from Bing on a brand-new key is transient
  (Bing has not fetched the key file yet) — wait and retry. Google is *not* an
  IndexNow participant; Google indexing still needs Search Console.
- **Blog canonical `/blog/index.html` → `/blog/`:** `/blog/` and
  `/blog/index.html` both served 200 with the latter as canonical (the root
  already uses `/`). Switched canonical, `og:url`, JSON-LD ids, breadcrumbs,
  every internal link, `rss.xml`, `llms.txt`, `md/writing.md`, and the sitemap
  to `/blog/`; `scripts/validate_site.py` `url_of()`/canonical expectation
  special-case `blog/index.html → /blog/`. No served file links the old URL now.
- **Homepage title:** `index.html` `<title>`/`og:title`/`twitter:title`, hero
  role line, and homepage Person JSON-LD description changed from
  “ML systems researcher” to “Deep Learning Researcher | AI Engineer”
  (name prefix `Mohammadreza Sharifi —` kept).
- **“Crawled – currently not indexed”:** all 17 canonical pages probed live —
  200, `index, follow`, self-canonical == sitemap loc — so no technical block.
  The one true duplicate pair, `publications/gateways.html` vs
  `papers/netbird-rl.html` (same H1/abstract, same paper), was differentiated by
  retitling the downloads page “…— paper & slides downloads — Mohammadreza
  Sharifi”. Remaining step is manual: Search Console → Request indexing.
- **New OG/share cards, drawn locally (no downloads):** with Windows built-in
  .NET `System.Drawing` (`Georgia`/`Arial` are system fonts; colours sampled
  from the existing card — bg `#F1EBDD`, subtitle `#34475C`, border `#D3CABA`).
  `assets/og-image.png` subtitle was erased and redrawn in place (monogram and
  name untouched). New cards reuse each page's own description/handles:
  `assets/og/social.png` (Social), `assets/og/publications.png` (Publications),
  `assets/og/cv.png` (CV), `assets/og/about.jpg` (About, portrait + text).
  Placed as `og:image`/`twitter:image` on their pages only.
- **Image sitemap:** `sitemap.xml` gained `xmlns:image` and per-page
  `image:image` entries (existing alt text reused as `image:title`) for the
  portrait, gallery photos, identity mark, figures, and OG cards. The validator
  now checks every `image:loc` resolves to a local file. Brand logos/icons are
  deliberately excluded.
- **PDFs split by engine:** `robots.txt` keeps `User-agent: *` +
  `Disallow: /assets/papers/` (Googlebot: HTML page is canonical) and adds an
  explicit `User-agent: Bingbot` + `Allow: /` group (specific groups win), so
  Bing may crawl/index the paper PDFs. PDFs are therefore *not* in the Google
  sitemap; they are submitted to Bing/IndexNow only.
- **External profiles** (GitHub, LinkedIn, X, Telegram, Scholar, ORCID,
  ResearchGate) cannot go in the sitemap or IndexNow (same-host rule). Their
  discoverability comes from `rel="me"` head links + JSON-LD `sameAs` Person
  graph on every page + the indexable `/social.html` + `assets/og/social.png`.
- **Dark-theme portrait shine bug:** reproduced in-browser — on hover in dark
  theme, `::after` translated +254px and rendered as a detached bright slab
  beside the photo (`overflow: visible`, no clipping; white `screen` blend on
  `#0E1621` glares). A first `clip-path` attempt was tested in-browser and
  rejected (the clip translates with the element). Fix in `css/style.css`:
  the shine element no longer translates — the band sweeps via
  `background-position` (300% size, `100% → 0%`), so it can only paint inside
  the portrait box; dark-theme overrides soften the band (0.42 → 0.16 white)
  and recolour the glow halo (steel-blue/warm). Re-verified in-browser.
- **Submission inventory (IndexNow, latest key):** 17 canonical pages + 20
  assets = portrait/gallery/identity images, all OG cards (old + new), the 3
  figures, `short_conf_paper.pdf`, `presentation.pdf`, and `cv.pdf`. Logos,
  favicons, `.tex`, and machine files (`rss.xml`, `llms.txt`) are not submitted.
- **Dark-theme favicon/logo invisible:** `assets/favicon.svg` paths lacked the
  `ink` class its `@media (prefers-color-scheme: dark)` rules target (and kept
  hard-coded navy `fill`/`stroke`), so the dark variant never applied; fixed by
  adding `class="ink"` to both paths and styling `fill`+`stroke` in CSS.
  `assets/logo-symbol.svg` was navy paths on transparent — invisible on the dark
  header/colophon — fixed with a permanent cream tile (`#F1EBDD` + hairline
  border), matching the PNG favicons/apple-touch icon, which were already
  cream-tile designs and needed no change.
- **Best Paper Award post (2026-12-23):** “Gateways Are a Set, Not a Vector”
  won First Place Best Paper at ICCKE 2026 (Ferdowsi University of Mashhad,
  9–10 Dec 2026). `/blog/posts/2026-12-23-best-paper-award.html` links the
  LinkedIn Honor/Certifications treasury records and shows the two certificates
  as pictures rendered from the owner's PDFs in a real browser (temporary
  localhost server + PDF viewer screenshots, cropped with .NET `System.Drawing`;
  the PDFs themselves are not hosted). Wired into blog index, homepage
  news/writing, `news.html`, publications news, RSS, sitemap (+ image entries),
  `llms.txt`/`llms-full.txt`, and `md/` mirrors so it is crawlable at depth 1,
  then submitted via IndexNow and (after deploy) Search Console.
- **Still manual in Search Console / Bing Webmaster:** resubmit
  `https://mrsharifi.me/sitemap.xml`; Request indexing for “Crawled – currently
  not indexed” URLs; Validate fix for redirect/alternate/blocked/noindex rows
  (expected to remain correctly excluded — see notes above).

---

## Known TODOs (never invented)

- `COC-IA` and `Gateways` DOIs are pending indexing.
- `Energy` is co-authored (second author) and links its Civilica record.
- Two `<!-- TODO(reza): ... -->` comments in posts flag optional claims.
- Lighthouse is not run here (no headless Chrome); run `npx lighthouse` after deploy.

---

## Repository map

```
css/style.css        modern design tokens + rich components + dark mode
css/print.css        print layout
js/main.js           theme, fade-up, BibTeX copy, CV copy, lazy PDF, tag filter
assets/fonts/        self-hosted Newsreader + IBM Plex Mono
assets/profile.*     jpg + webp + avif portrait
assets/og/           per-post 1200x630 social cards
assets/cv.pdf|.tex   CV (PDF built from the LaTeX source)
scripts/validate_site.py   CI + local validator
llms.txt llms-full.txt md/ AI-readable layer
sitemap.xml rss.xml robots.txt site.webmanifest
```
