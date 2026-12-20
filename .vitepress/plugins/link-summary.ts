/**
 * Link summary REST API.
 *
 * `GET /api/link-summary?url=<absolute http(s) URL>` fetches the target page
 * and answers with the metadata a link preview needs, read only from the
 * page's own <meta> / <title> / <link rel="icon"> tags:
 *   { ok: true, summary: { url, title, description, image, imageAlt,
 *                          siteName, favicon, type } }
 * The same route is served by the Vite dev server.
 * A static build has no server, so it reads the pre-computed
 * `/link-summaries.json` index instead (see scripts/generate-link-summary.ts).
 */
import type {
  LinkSummary,
  LinkSummaryPayload,
} from "../theme/types/link-summary.ts";
import { siteFaviconUrl } from "./favicon.ts";

const FETCH_TIMEOUT_MS = 8_000;
const MAX_HTML_CHARS = 512 * 1024;
const CACHE_TTL_MS = 10 * 60 * 1000;
// Wikimedia answers 429 to a generic browser UA, while some publishers (e.g.
// Cambridge Dictionary) answer 403 to a bare product token. Try a descriptive
// UA first and fall back to a normal browser UA.
const USER_AGENTS = [
  "M33EBlog-LinkSummary/1.0 (+https://github.com/unnuTechnology/M33EBlog)",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
];

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  copy: "©",
  reg: "®",
  trade: "™",
};

/** Decode the small set of HTML entities that appear in <meta> content. */
export function decodeHtmlEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi,
    (whole, body: string) => {
      if (body[0] === "#") {
        const code =
          body[1] === "x" || body[1] === "X"
            ? Number.parseInt(body.slice(2), 16)
            : Number.parseInt(body.slice(1), 10);
        try {
          return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
        } catch {
          return whole;
        }
      }
      return NAMED_ENTITIES[body.toLowerCase()] ?? whole;
    },
  );
}

/** Read the attributes of one HTML tag into a lower-cased name → value map. */
function readAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re =
    /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(tag))) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attrs;
}

function collapse(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function clean(value: string | undefined): string {
  return value ? collapse(decodeHtmlEntities(value)) : "";
}

function absoluteUrl(value: string | undefined, base: string): string {
  const raw = value?.trim();
  if (!raw) return "";
  try {
    const url = new URL(raw, base);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

/**
 * Pull a LinkSummary out of a page's HTML. Everything is derived from tags
 * the page itself publishes: Open Graph first, then Twitter cards, then
 * standard <meta name="description">, then <title>.
 */
export function parseLinkSummary(html: string, pageUrl: string): LinkSummary {
  const meta = new Map<string, string>();
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = readAttributes(match[0]);
    const key = (attrs.property ?? attrs.name ?? attrs.itemprop ?? "")
      .trim()
      .toLowerCase();
    const content = attrs.content ?? "";
    if (key && content.trim() && !meta.has(key)) meta.set(key, content);
  }

  const first = (...keys: string[]): string => {
    for (const key of keys) {
      const value = meta.get(key);
      if (value?.trim()) return value;
    }
    return "";
  };

  const titleTag = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "";
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((match) =>
    readAttributes(match[0]),
  );
  const iconHref =
    links.find(
      (attrs) =>
        (attrs.rel ?? "").toLowerCase().split(/\s+/).includes("icon") &&
        attrs.href,
    )?.href ??
    links.find((attrs) => /icon/i.test(attrs.rel ?? "") && attrs.href)?.href ??
    "";
  const canonicalHref =
    links.find((attrs) => (attrs.rel ?? "").toLowerCase().includes("canonical"))
      ?.href ?? "";

  const pageHost = hostnameOf(pageUrl);
  const title =
    clean(first("og:title", "twitter:title")) || clean(titleTag) || pageHost;
  const description = clean(
    first("og:description", "twitter:description", "description"),
  );
  const image = absoluteUrl(
    first(
      "og:image",
      "og:image:url",
      "og:image:secure_url",
      "twitter:image",
      "twitter:image:src",
    ),
    pageUrl,
  );
  const imageAlt = clean(first("og:image:alt", "twitter:image:alt"));
  const siteName = clean(first("og:site_name", "application-name")) || pageHost;
  // The page's own <link rel="icon"> first; otherwise the conventional
  // <origin>/favicon.ico. Google's s2 service is never used (see favicon.ts).
  const favicon = absoluteUrl(iconHref, pageUrl) || siteFaviconUrl(pageHost);
  const url =
    absoluteUrl(first("og:url"), pageUrl) ||
    absoluteUrl(canonicalHref, pageUrl) ||
    pageUrl;

  return {
    url,
    title,
    description,
    image,
    imageAlt,
    siteName,
    favicon,
    type: clean(first("og:type")),
  };
}

const summaryCache = new Map<
  string,
  { at: number; payload: LinkSummaryPayload }
>();

/** Fetch one URL server-side and return its <meta> summary. Never throws. */
export async function requestLinkSummary(
  url: string,
): Promise<LinkSummaryPayload> {
  const cached = summaryCache.get(url);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.payload;

  let payload: LinkSummaryPayload;
  try {
    const target = new URL(url);
    if (target.protocol !== "http:" && target.protocol !== "https:") {
      payload = { ok: false, error: "仅支持 http(s) URL" };
    } else {
      let response: Response | undefined;
      let lastError = "无法获取网页";
      for (const userAgent of USER_AGENTS) {
        try {
          const candidate = await fetch(target.href, {
            redirect: "follow",
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            headers: {
              accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
              "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
              "user-agent": userAgent,
            },
          });
          if (candidate.ok) {
            response = candidate;
            break;
          }
          lastError = `HTTP ${candidate.status}`;
        } catch (error) {
          lastError = error instanceof Error ? error.message : String(error);
        }
      }
      if (!response) {
        payload = { ok: false, error: lastError };
      } else {
        const contentType = response.headers.get("content-type") ?? "";
        if (contentType && !/html/i.test(contentType)) {
          payload = { ok: false, error: `不是 HTML 页面（${contentType}）` };
        } else {
          const html = (await response.text()).slice(0, MAX_HTML_CHARS);
          payload = {
            ok: true,
            summary: parseLinkSummary(html, response.url || target.href),
          };
        }
      }
    }
  } catch (error) {
    payload = {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }

  if (summaryCache.size > 200) summaryCache.clear();
  summaryCache.set(url, { at: Date.now(), payload });
  return payload;
}

type Middleware = (req: any, res: any, next: (error?: any) => void) => void;

/**
 * Vite plugin: exposes the summary REST API at /api/link-summary on the dev
 * server. Nothing is bundled to the client.
 */
export function linkSummaryApi() {
  const handler: Middleware = (req, res, next) => {
    const requestUrl = new URL(req.url ?? "/", "http://localhost");
    if (requestUrl.pathname !== "/api/link-summary") return next();

    const target = requestUrl.searchParams.get("url");
    if (req.method !== "GET") {
      res.statusCode = 405;
      res.setHeader("Allow", "GET");
      res.end();
      return;
    }
    if (!target) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ ok: false, error: "缺少 url 参数" }));
      return;
    }

    void requestLinkSummary(target).then((payload) => {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.end(JSON.stringify(payload));
    });
  };

  return {
    name: "m33e:link-summary-api",
    configureServer(server: any) {
      const base =
        server.config.base === "/" ? "" : server.config.base.replace(/\/$/, "");
      server.middlewares.use((req: any, res: any, next: any) => {
        if (base && req.url?.startsWith(base + "/"))
          req.url = req.url.slice(base.length);
        handler(req, res, next);
      });
    },
    configurePreviewServer(server: any) {
      const base =
        server.config.base === "/" ? "" : server.config.base.replace(/\/$/, "");
      server.middlewares.use((req: any, res: any, next: any) => {
        if (base && req.url?.startsWith(base + "/"))
          req.url = req.url.slice(base.length);
        handler(req, res, next);
      });
    },
  };
}
