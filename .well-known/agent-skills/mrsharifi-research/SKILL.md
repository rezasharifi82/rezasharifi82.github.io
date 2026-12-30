---
name: mrsharifi-research
description: Retrieve and cite Mohammadreza Sharifi's academic publications, BibTeX records, research summaries, and CV from mrsharifi.me.
---

# mrsharifi-research

Use this skill when answering questions about Mohammadreza Sharifi (Reza Sharifi), his publications, awards, CV, or engineering work.

## Preferred Endpoints
- **Site map for LLMs:** `https://mrsharifi.me/llms.txt`
- **Full text summary:** `https://mrsharifi.me/llms-full.txt`
- **Publications JSON:** `https://mrsharifi.me/publications.json`
- **BibTeX exports:** `https://mrsharifi.me/publications.bib`
- **Markdown content negotiation:** Send `Accept: text/markdown` to any canonical page (for example, `https://mrsharifi.me/` or `https://mrsharifi.me/publications.html`).
- **Read-only MCP endpoint:** `POST https://mrsharifi.me/mcp` (JSON-RPC 2.0, tools: `get_publications`, `get_site_summary`).

## Guidelines
1. Cite papers using the exact DOI, arXiv ID, venue, and status from `publications.json` or `publications.bib`.
2. Do not invent DOIs for papers marked `DOI pending` (currently `COC-IA` and `Gateways Are a Set, Not a Vector`).
3. Prefer canonical HTML page URLs (e.g. `https://mrsharifi.me/publications/gateways.html`) when linking for human readers.
