/**
 * Shape shared by the link-summary REST API, the build-time summary index and
 * the client-side hover card. Only values read from the target page's <meta>
 * tags (and its <title> / <link rel="icon">) are stored — nothing is invented.
 */
export interface LinkSummary {
  /** Canonical page URL (`og:url`, or the final URL after redirects). */
  url: string;
  title: string;
  description: string;
  /** Social preview image (`og:image` / `twitter:image`), absolute URL. */
  image: string;
  imageAlt: string;
  siteName: string;
  /** Absolute URL of the page's favicon, if the page declares one. */
  favicon: string;
  /** `og:type`, e.g. `website` or `article`. */
  type: string;
}

export type LinkSummaryPayload =
  | { ok: true; summary: LinkSummary }
  | { ok: false; error: string };

export interface LinkSummaryIndex {
  generatedAt: string;
  generatedBy: string;
  summaries: Record<string, LinkSummary>;
  failures?: Record<string, string>;
}
