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

function jsonRpcResponse(id, result) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
      "Content-Signal": CONTENT_SIGNAL,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function jsonRpcError(id, code, message) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Content-Signal": CONTENT_SIGNAL,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

const MCP_TOOLS = [
  {
    name: "get_publications",
    description:
      "Return structured JSON metadata for all publications by Mohammadreza Sharifi (title, authors, venue, year, status, DOI, arXiv, topics, abstract, BibTeX).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_site_summary",
    description:
      "Return the curated llms.txt overview of mrsharifi.me including biography, pages, papers, writing, and contact links.",
    inputSchema: { type: "object", properties: {} },
  },
];

async function handleMcp(request, url) {
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
      },
    });
  }
  if (method === "GET") {
    const cardUrl = new URL("/.well-known/mcp/server-card.json", url.origin);
    const cardRes = await fetch(cardUrl.toString(), { cf: { cacheTtl: 3600, cacheEverything: true } });
    return new Response(cardRes.body, {
      status: cardRes.status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Content-Signal": CONTENT_SIGNAL,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  if (method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonRpcError(null, -32700, "Parse error");
  }
  const { id, method: rpcMethod, params } = body || {};
  if (rpcMethod === "initialize") {
    return jsonRpcResponse(id, {
      protocolVersion: "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "mrsharifi-me", version: "1.0.0" },
    });
  }
  if (rpcMethod === "notifications/initialized") {
    return new Response(null, {
      status: 202,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
  if (rpcMethod === "ping") {
    return jsonRpcResponse(id, {});
  }
  if (rpcMethod === "tools/list") {
    return jsonRpcResponse(id, { tools: MCP_TOOLS });
  }
  if (rpcMethod === "tools/call") {
    const toolName = params?.name;
    if (toolName === "get_publications") {
      const res = await fetch(new URL("/publications.json", url.origin).toString(), {
        cf: { cacheTtl: 600, cacheEverything: true },
      });
      const text = await res.text();
      return jsonRpcResponse(id, { content: [{ type: "text", text }] });
    }
    if (toolName === "get_site_summary") {
      const res = await fetch(new URL("/llms.txt", url.origin).toString(), {
        cf: { cacheTtl: 600, cacheEverything: true },
      });
      const text = await res.text();
      return jsonRpcResponse(id, { content: [{ type: "text", text }] });
    }
    return jsonRpcError(id, -32602, `Unknown tool: ${toolName}`);
  }
  return jsonRpcError(id, -32601, `Method not found: ${rpcMethod}`);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();
    const pathname = url.pathname;

    // 0. Read-only MCP endpoint (Streamable HTTP JSON-RPC 2.0)
    if (pathname === "/mcp") {
      return handleMcp(request, url);
    }

    if (method !== "GET" && method !== "HEAD") {
      return fetch(request);
    }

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
      pathname === "/.well-known/agent-skills/index.json" ||
      pathname === "/.well-known/mcp/server-card.json"
    ) {
      headers.set("Content-Type", "application/json; charset=utf-8");
    } else if (
      (pathname.startsWith("/md/") && pathname.endsWith(".md")) ||
      (pathname.startsWith("/.well-known/agent-skills/") && pathname.endsWith(".md"))
    ) {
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
