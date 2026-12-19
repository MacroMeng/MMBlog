import type MarkdownIt from "markdown-it";

const EXTERNAL_URL = /^https?:\/\//i;

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function hostnameOf(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

/**
 * Decorates every external markdown link in article content with the page's
 * own affordances: the site's favicon on the left, a Material Symbols
 * `arrow_outward` on the right, and the `data-link-preview` hook the hover
 * summary card listens for. Interwiki links (`.m3e-interwiki`) keep their
 * own, lighter treatment and are left alone.
 *
 * The DOM lives in the article flow so the decoration is present in the
 * static HTML (no client-side layout shift). `m3e-avatar` and `m3e-icon`
 * are the site's already-registered `@m3e/web` components.
 */
export function linkDecorator(md: MarkdownIt) {
  md.core.ruler.push("m3e_link_decorator", (state: any) => {
    for (const block of state.tokens) {
      const children = block.type === "inline" ? block.children : null;
      if (!children?.length) continue;

      // Walk backwards so the splices below do not invalidate earlier indices.
      for (let i = children.length - 1; i >= 0; i--) {
        const open = children[i];
        if (open.type !== "link_open") continue;

        const href = open.attrGet("href") ?? "";
        if (!EXTERNAL_URL.test(href)) continue;

        const classes = open.attrGet("class") ?? "";
        if (
          classes.includes("header-anchor") ||
          classes.includes("m3e-interwiki")
        ) {
          continue;
        }

        let close = i + 1;
        let hasMedia = false;
        while (
          close < children.length &&
          children[close].type !== "link_close"
        ) {
          if (children[close].type === "image") hasMedia = true;
          close++;
        }
        if (close >= children.length || hasMedia) continue;

        const host = hostnameOf(href);
        open.attrJoin("class", "m3e-link m3e-link--external");
        open.attrSet("data-link-preview", href);
        if (host) open.attrSet("data-link-preview-host", host);

        const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
          host || "example.com",
        )}&sz=64`;

        const before = new state.Token("html_inline", "", 0);
        before.content =
          `<m3e-avatar class="m3e-link__favicon" aria-hidden="true">` +
          `<img src="${escapeAttr(favicon)}" alt="" width="16" height="16" loading="lazy" decoding="async" referrerpolicy="no-referrer" />` +
          `</m3e-avatar><span class="m3e-link__label">`;

        const after = new state.Token("html_inline", "", 0);
        after.content = `</span><m3e-icon class="m3e-link__arrow" name="arrow_outward" aria-hidden="true"></m3e-icon>`;

        children.splice(close, 0, after);
        children.splice(i + 1, 0, before);
      }
    }
  });
}
