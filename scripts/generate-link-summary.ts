/**
 * Build-time companion to the link-summary REST API: a static VitePress build
 * has no server, so scan the docs for external links, fetch each page's
 * <meta> summary once (cached in .vitepress/link-summary-cache.json) and write
 * the result to docs/public/link-summaries.json for the hover card to read.
 *
 * Run with: pnpm link:summary   (pnpm build runs this before vitepress build)
 * A failed URL is recorded in `failures` and never breaks the build.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { requestLinkSummary } from "../.vitepress/plugins/link-summary.ts";
import { isGoogleFavicon, siteFaviconUrl } from "../.vitepress/plugins/favicon.ts";
import { interwiki } from "../.vitepress/plugins/wikilinker.ts";
import type {
  LinkSummary,
  LinkSummaryIndex,
  LinkSummaryPayload,
} from "../.vitepress/theme/types/link-summary.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = join(root, "docs");
const outFile = join(docsDir, "public", "link-summaries.json");
const cacheFile = join(root, ".vitepress", "link-summary-cache.json");
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

type CacheEntry = { fetchedAt: string; payload: LinkSummaryPayload };
type Cache = { entries: Record<string, CacheEntry> };

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function collectTokens(tokens: any[], out: Set<string>): void {
  for (const token of tokens) {
    if (token.type === "link_open") {
      const href = token.attrGet("href") ?? "";
      if (/^https?:\/\//i.test(href)) out.add(href);
    }
    if (token.children) collectTokens(token.children, out);
  }
}

function collectLinks(): string[] {
  const md = new MarkdownIt({ html: true, linkify: true });
  md.use(interwiki);
  const links = new Set<string>();
  for (const file of walk(docsDir).filter((path) => path.endsWith(".md"))) {
    const source = readFileSync(file, "utf8");
    collectTokens(md.parse(source, {}), links);
    // Raw HTML anchors are not link tokens; catch those too.
    for (const match of source.matchAll(
      /<a\b[^>]*\bhref\s*=\s*["'](https?:\/\/[^"']+)/gi,
    )) {
      links.add(match[1]);
    }
  }
  return [...links].sort();
}

const links = collectLinks();
let cache: Cache = { entries: {} };
if (existsSync(cacheFile)) {
  try {
    cache = JSON.parse(readFileSync(cacheFile, "utf8")) as Cache;
  } catch {
    cache = { entries: {} };
  }
}

const summaries: Record<string, LinkSummary> = {};
const failures: Record<string, string> = {};
let fetched = 0;
let reused = 0;

for (const url of links) {
  const cached = cache.entries[url];
  let payload: LinkSummaryPayload | undefined;
  if (cached && Date.now() - Date.parse(cached.fetchedAt) < MAX_AGE_MS) {
    payload = cached.payload;
    reused++;
  } else {
    payload = await requestLinkSummary(url);
    fetched++;
    if (payload.ok)
      cache.entries[url] = { fetchedAt: new Date().toISOString(), payload };
    else if (cached) payload = cached.payload; // keep the last known good summary
  }
  if (payload.ok) {
    // Older cache entries stored a Google s2 favicon; rewrite them to the
    // page's own root icon so the published index never points at s2.
    const summary = { ...payload.summary };
    if (isGoogleFavicon(summary.favicon)) {
      try {
        summary.favicon = siteFaviconUrl(new URL(url).hostname);
      } catch {
        summary.favicon = "";
      }
    }
    summaries[url] = summary;
  } else failures[url] = payload.error;
}

const index: LinkSummaryIndex = {
  generatedAt: new Date().toISOString(),
  generatedBy: "scripts/generate-link-summary.ts",
  summaries,
  ...(Object.keys(failures).length ? { failures } : {}),
};

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${JSON.stringify(index, null, 2)}\n`, "utf8");
writeFileSync(cacheFile, `${JSON.stringify(cache, null, 2)}\n`, "utf8");
console.log(
  `[link-summary] ${Object.keys(summaries).length}/${links.length} summaries (${fetched} fetched, ${reused} cached) → ${outFile}`,
);
if (Object.keys(failures).length) {
  console.warn(`[link-summary] failed: ${Object.keys(failures).join(", ")}`);
}
