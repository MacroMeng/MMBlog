/**
 * Favicon URL resolution shared by the markdown link decorator, the link
 * summary parser and the hover preview card.
 *
 * Google's `s2/favicons` endpoint is deliberately never used: it is blocked
 * for many readers (and fails intermittently elsewhere). A page's own
 * `<link rel="icon">` is preferred, then `<origin>/favicon.ico`, then
 * DuckDuckGo's icon proxy as a last resort.
 */

const GOOGLE_FAVICON =
  /^https?:\/\/(?:www\.)?google\.[^/]+\/s2\/favicons(?:[/?]|$)/i;

/** Strip a leading `www.` so `www.example.com` and `example.com` agree. */
export function bareHost(host: string): string {
  return host.trim().replace(/^www\./i, "");
}

export function isGoogleFavicon(url: string | undefined): boolean {
  return Boolean(url && GOOGLE_FAVICON.test(url.trim()));
}

export function siteFaviconUrl(host: string): string {
  const bare = bareHost(host);
  return bare ? `https://${bare}/favicon.ico` : "";
}

export function duckDuckGoFaviconUrl(host: string): string {
  const bare = bareHost(host);
  return bare ? `https://icons.duckduckgo.com/ip3/${bare}.ico` : "";
}

/**
 * Ordered, de-duplicated favicon candidates for a host: the page's declared
 * icon first, then the site root, then DuckDuckGo. Google's s2 URL is treated
 * as "no declared icon" so old cached summaries do not leak it back in.
 */
export function faviconCandidates(
  host: string,
  declared?: string | undefined,
): string[] {
  const out: string[] = [];
  const add = (value: string | undefined) => {
    const url = (value ?? "").trim();
    if (url && !isGoogleFavicon(url) && !out.includes(url)) out.push(url);
  };
  add(declared);
  add(siteFaviconUrl(host));
  add(duckDuckGoFaviconUrl(host));
  return out;
}

/** First candidate, or an empty string when the host is unknown. */
export function resolveFavicon(
  host: string,
  declared?: string | undefined,
): string {
  return faviconCandidates(host, declared)[0] ?? "";
}
