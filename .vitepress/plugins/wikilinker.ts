import type MarkdownIt from "markdown-it";

const enc = encodeURIComponent;
const wiki = (t: string) => enc(t.trim().replace(/\s+/g, "_"));
const hostOf = (href: string) => {
  try {
    return new URL(href).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
};

export const interwikiMap: Record<string, (t: string) => string> = {
  Wikipedia: (t) => `https://zh.wikipedia.org/wiki/${wiki(t)}`,
  Qiuwen: (t) => `https://www.qiuwenbaike.cn/wiki/${wiki(t)}`,
  BaiduBaike: (t) => `https://baike.baidu.com/item/${enc(t.trim())}`,
  CambridgeDict: (t) =>
    `https://dictionary.cambridge.org/dictionary/english-chinese-simplified/${enc(t.trim().toLowerCase().replace(/\s+/g, "-"))}`,
  BingSearch: (t) => `https://www.bing.com/search?q=${enc(t.trim())}`,
  GitHub: (t) => `https://github.com/${t.trim()}`,
};

/** Material Symbols glyph shown before an interwiki link, keyed by data-interwiki (see links.css). */
export const interwikiIcons: Record<string, string> = {
  Wikipedia: "public",
  Qiuwen: "menu_book",
  BaiduBaike: "menu_book",
  CambridgeDict: "menu_book",
  BingSearch: "travel_explore",
  GitHub: "code",
};

/**
 * `[[Namespace:Content]]`, optionally followed by a display label. Both the
 * original `|display` form and the `:display` form are accepted; when no
 * label is given the link text is the Content part, e.g.
 * `[[GitHub:unnuTechnology/M33EBlog]]` → "unnuTechnology/M33EBlog".
 */
const RE =
  /^\[\[([A-Za-z][A-Za-z0-9]*):([^\[\]|\n]+?)(?:(?:\||:)([^\[\]\n]+?))?\]\]/;

export function interwiki(md: MarkdownIt) {
  md.inline.ruler.before("link", "interwiki", (state, silent) => {
    if (state.linkLevel > 0) return false;
    if (state.src.charCodeAt(state.pos) !== 0x5b /* [ */) return false; // 快速路径
    const m = RE.exec(state.src.slice(state.pos));
    if (!m) return false;
    const [raw, prefix, target, label] = m;
    const build = interwikiMap[prefix];
    if (!build) return false; // 未知前缀 → 回退普通 Markdown
    if (!silent) {
      const href = build(target);
      const host = hostOf(href);
      const open = state.push("link_open", "a", 1);
      open.attrs = [
        ["href", href],
        ["class", "m3e-interwiki"],
        ["data-interwiki", prefix],
        ["data-link-preview", href],
      ];
      if (host) open.attrs.push(["data-link-preview-host", host]);
      state.push("html_inline", "", 0).content =
        '<span class="m3e-link__label">';
      state.push("text", "", 0).content = (label ?? target).trim();
      state.push("html_inline", "", 0).content =
        '</span><m3e-icon class="m3e-link__arrow" name="arrow_outward" aria-hidden="true"></m3e-icon>';
      state.push("link_close", "a", -1);
    }
    state.pos += raw.length;
    return true;
  });
}
