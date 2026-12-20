import type MarkdownIt from "markdown-it";

type RenderRule = (
  tokens: any[],
  idx: number,
  options: any,
  env: any,
  self: any,
) => string;

/**
 * GitHub-alert type → Material Symbols glyph and `m3e-callout` variant.
 * `note`/`info` are informational, `tip` is a suggestion, `important` is a
 * highlight and `warning`/`caution` share M3's error role.
 */
const ALERT_ICONS: Record<string, string> = {
  note: "info",
  tip: "lightbulb",
  important: "priority_high",
  warning: "warning",
  caution: "dangerous",
};

const ALERT_VARIANTS: Record<string, string> = {
  note: "primary",
  tip: "tertiary",
  important: "secondary",
  warning: "error",
  caution: "error",
};

/** VitePress `:::` container type → callout glyph and variant. */
const CONTAINER_ICONS: Record<string, string> = {
  tip: "lightbulb",
  note: "info",
  info: "info",
  important: "priority_high",
  warning: "warning",
  danger: "dangerous",
  caution: "dangerous",
  details: "expand_more",
};

const CONTAINER_VARIANTS: Record<string, string> = {
  tip: "tertiary",
  note: "primary",
  info: "primary",
  important: "secondary",
  warning: "error",
  danger: "error",
  caution: "error",
  details: "surface",
};

/** Default titles VitePress uses when a container has no inline title. */
const CONTAINER_TITLES: Record<string, string> = {
  tip: "TIP",
  info: "INFO",
  warning: "WARNING",
  danger: "DANGER",
  details: "Details",
  note: "NOTE",
  important: "IMPORTANT",
  caution: "CAUTION",
};

/**
 * Containers with their own rendering that must not become callouts:
 * `v-pre`/`raw` are escape hatches and `code-group` renders tabbed code.
 */
const CONTAINER_SKIP = new Set(["v-pre", "raw", "code-group"]);

function icon(name: string): string {
  return `<m3e-icon slot="icon" name="${name}" aria-hidden="true"></m3e-icon>`;
}

function label(title: string, className?: string): string {
  const cls = className ? ` class="${className}"` : "";
  return `<span slot="label"${cls}>${title}</span>`;
}

/**
 * Builds the minimal inline-render environment for a container title.
 *
 * VitePress renders container titles with `md.renderInline(info, { references,
 * frontmatter, cleanUrls, relativePath, relativizeUrls })` — deliberately no
 * `path`/`realPath`. Passing the full page `env` instead lets the blog plugin's
 * core rule (`vitepress_blog`) run `applyBlog` on the title, which appends the
 * post byline and post navigation inside the callout label. Copying VitePress'
 * shape keeps the title inline render identical to the stock renderer while
 * the plugin's `typeof env.path !== "string"` guard skips it.
 */
function titleEnv(env: any): Record<string, unknown> {
  return {
    references: env?.references,
    frontmatter: env?.frontmatter,
    cleanUrls: env?.cleanUrls,
    relativePath: env?.relativePath,
    relativizeUrls: env?.relativizeUrls,
  };
}

/**
 * Renders GitHub alerts (`> [!NOTE]`), VitePress `:::` containers and GFM
 * task-list checkboxes through the `@m3e/web` component library.
 *
 * - `alert_open` / `alert_close` become `m3e-callout`, with the type-mapped
 *   glyph in the `icon` slot and the title in the `label` slot.
 * - `container_<name>_open` / `container_<name>_close` become `m3e-callout`
 *   too. The container title is emitted by the open renderer itself (there is
 *   no separate title token), so it is rendered inline and placed in the
 *   `label` slot. `::: details` stays collapsible by wrapping the callout in
 *   `<details>` with a `<summary>`.
 * - GFM task-list checkboxes become `m3e-checkbox`. VitePress 2 emits a
 *   `checkbox_input` token plus a separate `label` token; older markdown-it
 *   emits a `checkbox` token carrying `meta.checked`. Both are handled.
 *
 * Only renderer rules are overridden, so the token stream and inline parsing
 * are left untouched.
 */
export function mdComponents(md: MarkdownIt): void {
  const rules = md.renderer.rules;

  const renderCheckbox: RenderRule = (tokens, idx) => {
    const token = tokens[idx];
    const checked = token.meta?.checked ?? token.attrGet("checked") != null;

    const attrs = ["id", "name", "value", "required", "disabled"]
      .map((name) => {
        const value = token.attrGet(name);
        return value == null ? null : `${name}="${md.utils.escapeHtml(value)}"`;
      })
      .filter((part): part is string => Boolean(part))
      .join(" ");

    return (
      `<m3e-checkbox class="task-list-item-checkbox m3e-checkbox"` +
      `${checked ? " checked" : ""}${attrs ? ` ${attrs}` : ""}>` +
      `</m3e-checkbox>`
    );
  };

  // VitePress 2 uses `checkbox_input`; keep the legacy `checkbox` rule in
  // step so either token shape renders the M3E control.
  rules.checkbox_input = renderCheckbox;
  rules.checkbox = renderCheckbox;

  const renderAlertOpen: RenderRule = (tokens, idx) => {
    const meta = tokens[idx].meta ?? {};
    const type = meta.type ?? "note";
    const variant = ALERT_VARIANTS[type] ?? "primary";
    const title = md.utils.escapeHtml(meta.title ?? type);

    return (
      `<m3e-callout variant="${variant}"` +
      ` class="markdown-alert markdown-alert-${type}">` +
      icon(ALERT_ICONS[type] ?? "info") +
      label(title, "markdown-alert-title")
    );
  };

  rules.alert_open = renderAlertOpen;
  rules.alert_close = (): string => "</m3e-callout>";

  const containerOpenKeys = Object.keys(rules).filter((key) =>
    /^container_(.+)_open$/.test(key),
  );

  for (const key of containerOpenKeys) {
    const name = /^container_(.+)_open$/.exec(key)?.[1] ?? "";
    if (CONTAINER_SKIP.has(name)) continue;

    const renderContainerOpen: RenderRule = (tokens, idx, _options, env) => {
      const token = tokens[idx];
      const info = token.info.trim().slice(name.length).trim();
      const noTitle = token.attrGet("no-title") === "" && name !== "details";
      const title = info || CONTAINER_TITLES[name] || name.toUpperCase();
      const renderedTitle = noTitle
        ? ""
        : md.renderInline(md.utils.escapeHtml(title), titleEnv(env));
      const variant = CONTAINER_VARIANTS[name] ?? "primary";
      const iconName = CONTAINER_ICONS[name] ?? "info";

      if (name === "details") {
        return (
          `<details class="m3e-details">` +
          `<summary class="m3e-details__summary">` +
          icon(iconName) +
          `<span>${renderedTitle}</span>` +
          `</summary>` +
          `<m3e-callout variant="surface">`
        );
      }

      return (
        `<m3e-callout variant="${variant}"` +
        ` class="${name} custom-block">` +
        icon(iconName) +
        (renderedTitle ? label(renderedTitle, "custom-block-title") : "")
      );
    };

    const renderContainerClose: RenderRule = () =>
      name === "details" ? "</m3e-callout></details>" : "</m3e-callout>";

    rules[key] = renderContainerOpen;
    rules[`container_${name}_close`] = renderContainerClose;
  }
}
