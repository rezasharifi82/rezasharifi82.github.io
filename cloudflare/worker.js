/**
 * Cloudflare Worker for mrsharifi.me
 *
 * Adds edge-level Agent Readiness, SEO, security, and caching enhancements
 * in front of GitHub Pages without altering any human-facing HTML.
 *
 * Features:
 *   1. Markdown content negotiation (Accept: text/markdown -> /md/*.md)
 *   2. RFC 8288 Link headers (api-catalog, llms.txt, sitemap, rss, md mirror)
 *   3. Content-Signal header (ai-train=yes, search=yes, ai-input=yes)
 *   4. Proper MIME types for .well-known/api-catalog, .md, and .bib
 *   5. Security headers (HSTS, nosniff, Referrer-Policy, Permissions-Policy)
 *   6. Optimized Cache-Control for fonts, static assets, and discovery files
 */

const CONTENT_SIGNAL = "ai-train=yes, search=yes, ai-input=yes";

const MD_ROUTES = {
  "/": "/md/index.md",
  "/index.html": "/md/index.md",
  "/about": "/md/about.md",
  "/about.html": "/md/about.md",
  "/cv": "/md/cv.md",
  "/cv.html": "/md/cv.md",
  "/publications": "/md/publications.md",
  "/publications.html": "/md/publications.md",
  "/social": "/md/social.md",
  "/social.html": "/md/social.md",
  "/news": "/md/news.md",
  "/news.html": "/md/news.md",
  "/blog": "/md/writing.md",
  "/blog/": "/md/writing.md",
  "/blog/index.html": "/md/writing.md",
  "/papers/netbird-rl": "/md/papers/netbird-rl.md",
  "/papers/netbird-rl.html": "/md/papers/netbird-rl.md",
};

function resolveMarkdownPath(pathname) {
  if (MD_ROUTES[pathname]) {
    return MD_ROUTES[pathname];
  }
  const blogMatch = pathname.match(/^\/blog\/posts\/([a-z0-9-]+)(?:\.html)?$/i);
  if (blogMatch) {
    return `/md/blog/${blogMatch[1]}.md`;
  }
  const pubMatch = pathname.match(/^\/publications\/([a-z0-9-]+)(?:\.html)?$/i);
  if (pubMatch) {
    return `/md/publications/${pubMatch[1]}.md`;
  }
  return null;
}

function prefersMarkdown(acceptHeader) {
  if (!acceptHeader || !acceptHeader.includes("text/markdown")) {
    return false;
  }
  let mdQ = 0;
  let htmlQ = 0;
  for (const part of acceptHeader.split(",")) {
    const segments = part.trim().split(";").map((s) => s.trim());
    const type = segments[0].toLowerCase();
    let q = 1;
    for (const seg of segments.slice(1)) {
      if (seg.toLowerCase().startsWith("q=")) {
        const parsed = parseFloat(seg.slice(2));
        if (!Number.isNaN(parsed)) q = parsed;
      }
    }
    if (type === "text/markdown") mdQ = Math.max(mdQ, q);
    if (type === "text/html") htmlQ = Math.max(htmlQ, q);
  }
  return mdQ > 0 && mdQ >= htmlQ;
}

function buildLinkHeader(mdPath) {
  const links = [
    '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
    '</llms.txt>; rel="describedby"; type="text/plain"',
    '</llms-full.txt>; rel="service-doc"; type="text/plain"',
    '</sitemap.xml>; rel="sitemap"; type="application/xml"',
    '</rss.xml>; rel="alternate"; type="application/rss+xml"',
  ];
  if (mdPath) {
    links.push(`<${mdPath}>; rel="alternate"; type="text/markdown"`);
  }
  return links.join(", ");
}

function applySecurityHeaders(headers) {
  headers.set("Content-Signal", CONTENT_SIGNAL);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("X-Frame-Options", "SAMEORIGIN");
}

function mergeVary(headers, value) {
  const existing = headers.get("Vary") || "";
  const parts = existing
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const lower = new Set(parts.map((s) => s.toLowerCase()));
  for (const v of value.split(",").map((s) => s.trim())) {
    if (v && !lower.has(v.toLowerCase())) {
      parts.push(v);
      lower.add(v.toLowerCase());
    }
  }
  if (parts.length > 0) {
    headers.set("Vary", parts.join(", "));
  }
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    if (method !== "GET" && method !== "HEAD") {
      return fetch(request);
    }

    const pathname = url.pathname;
    const mdPath = resolveMarkdownPath(pathname);

    // 1. Markdown content negotiation for AI agents & LLM clients
    if (mdPath && prefersMarkdown(request.headers.get("Accept"))) {
      const mdUrl = new URL(mdPath, url.origin);
      const mdRes = await fetch(mdUrl.toString(), {
        method: "GET",
        headers: {
          Accept: "text/plain, text/markdown, */*",
          "User-Agent": request.headers.get("User-Agent") || "mrsharifi-edge-worker",
        },
        cf: { cacheTtl: 600, cacheEverything: true },
      });

      if (mdRes.ok) {
        const body = await mdRes.text();
        const approxTokens = Math.max(1, Math.ceil(body.length / 4));
        const headers = new Headers();
        headers.set("Content-Type", "text/markdown; charset=utf-8");
        headers.set("X-Markdown-Tokens", String(approxTokens));
        headers.set("Link", buildLinkHeader(mdPath));
        headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
        headers.set("Access-Control-Allow-Origin", "*");
        mergeVary(headers, "Accept, Accept-Encoding");
        applySecurityHeaders(headers);

        return new Response(method === "HEAD" ? null : body, {
          status: 200,
          headers,
        });
      }
    }

    // 2. Fetch normally from GitHub Pages origin
    const originRes = await fetch(request);
    const headers = new Headers(originRes.headers);
    const contentType = (headers.get("Content-Type") || "").toLowerCase();

    applySecurityHeaders(headers);

    // Fix MIME types for discovery & machine-readable resources
    if (pathname === "/.well-known/api-catalog") {
      headers.set("Content-Type", "application/linkset+json; charset=utf-8");
    } else if (
      pathname === "/.well-known/agent-card.json" ||
      pathname === "/.well-known/agent-skills/index.json"
    ) {
      headers.set("Content-Type", "application/json; charset=utf-8");
    } else if (pathname.startsWith("/md/") && pathname.endsWith(".md")) {
      headers.set("Content-Type", "text/markdown; charset=utf-8");
    } else if (pathname === "/publications.bib") {
      headers.set("Content-Type", "application/x-bibtex; charset=utf-8");
    }

    // Add RFC 8288 Link headers and Vary: Accept on HTML responses
    if (contentType.includes("text/html") && originRes.status === 200) {
      headers.set("Link", buildLinkHeader(mdPath));
      mergeVary(headers, "Accept, Accept-Encoding");
    }

    // Edge caching improvements for static assets & discovery files
    if (originRes.status === 200) {
      if (pathname.startsWith("/assets/fonts/") && pathname.endsWith(".woff2")) {
        headers.set("Cache-Control", "public, max-age=31536000, immutable");
      } else if (
        pathname.startsWith("/assets/") ||
        pathname.startsWith("/css/") ||
        pathname.startsWith("/js/")
      ) {
        headers.set("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
      } else if (
        pathname === "/robots.txt" ||
        pathname === "/llms.txt" ||
        pathname === "/llms-full.txt" ||
        pathname === "/sitemap.xml" ||
        pathname === "/rss.xml" ||
        pathname.startsWith("/.well-known/")
      ) {
        headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=3600");
      }
    }

    return new Response(originRes.body, {
      status: originRes.status,
      statusText: originRes.statusText,
      headers,
    });
  },
};
