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
- **`sitemap.xml`** lists every indexable page (no 404, no stubs, no PDFs).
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
