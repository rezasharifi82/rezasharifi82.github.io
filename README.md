# mrsharifi.me

Personal academic and engineering site of **Mohammadreza Sharifi** (Reza).
Static, hand-written HTML/CSS/JS on GitHub Pages. No build step, no framework.

- **Domain:** https://mrsharifi.me (HTTPS enforced)
- **Repo:** github.com/rezasharifi82/rezasharifi82.github.io
- **Validator:** `python3 scripts/validate_site.py` (also runs in CI)

---

## Layout

The site uses the editorial **card / logo / photo layout** (hero, experience
cards with organisation logos, news, papers, honors, blog, quotes, hobbies,
social grid, identity mark, contact) with the full tab navbar:

```
News · Publications · Blog · Gallery · Jokes · Hobbies · Social · About · CV
```

Routes:

```
/                       Home (hero, experience, news, papers, honors, blog,
                        quotes, fun facts, jokes, hobbies, social, identity, contact)
/news.html              Research & career timeline
/publications.html      Publications index (tags, abstracts, BibTeX copy)
/publications/*.html    Canonical paper pages (6)
/papers/netbird-rl.html ICCKE 2026 paper, PDF + slides, notes
/blog/index.html        Writing archive
/blog/posts/*.html      Long-form posts (3)
/gallery.html           Photos, identity mark, paper figures (lightbox)
/hobbies.html           Interests
/jokes.html             Math & engineering humour
/social.html            Profiles & inboxes
/about.html             Bio, industry/research, teaching, honors, skills, contact
/cv.html                CV (two-column, print-friendly)
/404.html               Custom noindex error page
```

---

## Colour palette (navy / ivory / warm paper)

Tokens live at the top of `css/style.css`; the card layout uses them throughout.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#FAF7F1` | `#0E1621` | page ground |
| `--paper-2` | `#F1EBDD` | `#16202E` | raised surfaces |
| `--card-bg` | `#FFFFFF` | `#16202E` | cards |
| `--ink` | `#172B45` | `#E6E2D8` | text / headings |
| `--navy` | `#172B45` | `#D6E6FA` | wordmark, links |
| `--accent` | `#2E4A6B` | `#A8B3C1` | button gradient stop |
| `--slate` | `#46566B` | `#A8B3C1` | metadata |
| `--rust` | `#B4431A` | `#E08A63` | eyebrow / hover accent |
| `--hairline` | `#D8D0C0` | `rgba(148,163,184,.20)` | dividers |

Typography is the original stack (Newsreader + Plus Jakarta Sans + JetBrains
Mono, plus Dancing Script for the joke card), loaded from Google Fonts.
Theme toggle persists in `localStorage`; dark mode is available site-wide.

`css/print.css` provides a clean print layout; `js/main.js` powers the theme
toggle, preloader, hero canvas, scroll reveals, `data-detail` modals, BibTeX
copy, gallery lightbox, and the navbar mark.

---

## Search / AEO / LLM layer (kept)

Every indexable page carries: canonical URL, unique title/description, Open
Graph (+ `og:image:alt`), Twitter card, `theme-color`, RSS autodiscovery, and
`robots` with `max-image-preview:large, max-snippet:-1`. JSON-LD is present on
every page (Person / WebSite / ScholarlyArticle / BlogPosting / CollectionPage,
plus BreadcrumbList where relevant).

- **Google Scholar:** every publication page and the paper page carry
  `citation_title`, `citation_author`, `citation_journal_title` /
  `citation_conference_title`, `citation_doi`, `citation_arxiv_id`, and
  `citation_pdf_url` where applicable.
- **robots.txt:** explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User,
  ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Perplexity-User,
  Google-Extended, Applebot-Extended, CCBot, meta-externalagent, Amazonbot.
- **`llms.txt`** — curated site map for LLMs.
- **`llms-full.txt`** — the whole site's essential text in one file.
- **`md/`** — deliberate markdown mirrors (`md/index.md`, `about.md`,
  `publications.md`, `cv.md`, `writing.md`, `md/blog/*.md`,
  `md/publications/*.md`).
- **`/a9f3c2e7b14d6f08c5a2e9d3b7f1c4a6.txt`** — IndexNow key for Bing/Seznam.
- **`sitemap.xml`** lists every indexable page (no 404, no PDFs).
- **`rss.xml`** carries per-item `<category>` tags.

The old broken GTM/gtag hybrid was removed; the site ships no third-party
analytics by default. To add privacy-friendly counting, insert one deferred
GoatCounter/Plausible snippet in the document head.

---

## Validate & publish

```bash
python3 scripts/validate_site.py
```

CI (`.github/workflows/validate.yml`) runs the validator on every push/PR to
`main`. Deploy is GitHub Pages from `main` (`.nojekyll`, `CNAME` = mrsharifi.me).
After deploy, request indexing in Google Search Console / Bing Webmaster Tools.

---

## Known TODOs (never invented)

- `COC-IA` and `Gateways` DOIs are pending indexing.
- `Energy` is co-authored (second author) and links its Civilica record.
- Two `<!-- TODO(reza): ... -->` comments in posts flag optional claims.
- Lighthouse is not run here (no headless Chrome); run `npx lighthouse` after deploy.

---

## Repository map

```
css/style.css        card/logo layout + navy/ivory tokens + dark mode
css/print.css        print layout
js/main.js           theme, preloader, canvas, reveals, modals, BibTeX, lightbox
assets/fonts/        self-hosted Newsreader + IBM Plex Mono (also usable)
assets/profile.*     jpg + webp + avif portrait
assets/og/           per-post 1200x630 social cards
assets/cv.pdf|.tex   CV (PDF built from the LaTeX source)
scripts/validate_site.py   CI + local validator
llms.txt llms-full.txt md/ AI-readable layer
sitemap.xml rss.xml robots.txt site.webmanifest
```
