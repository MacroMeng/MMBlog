import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, ".vitepress/dist");
let failed = 0;

function check(label, condition) {
  if (condition) {
    console.log(`  ✓ ${label}`);
  } else {
    console.error(`  ✗ ${label}`);
    failed += 1;
  }
}

function read(relative) {
  return readFileSync(join(dist, relative), "utf8");
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

function count(source, pattern) {
  return (source.match(pattern) ?? []).length;
}

console.log("M33E Blog smoke checks");

const home = read("index.html");
const about = read("about.html");
const blog = read("blog/index.html");
const post = read("blog/mdiatribe-vol-1.html");
const feed = read("blog/feed.xml");
const oneLiners = JSON.parse(read("hitokoto.json"));
const cssSource = walk(join(root, ".vitepress/theme"))
  .filter((file) => /\.(vue|css)$/.test(file))
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");
const packageJson = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
);

check("home uses the custom m3e-home layout", home.includes("M3EHomeLayout"));
check(
  "home renders the hero + one-liner",
  home.includes("hero__title") && home.includes("one-liner"),
);
check(
  "home derives posts from frontmatter (PostCard)",
  home.includes("post-card") && count(home, /<m3e-card/g) >= 5,
);
check(
  "home displays the frontmatter author name (Meng)",
  home.includes("Meng"),
);
check(
  "home renders the configured stat cards",
  ["篇公开笔记", "Material 3 Expressive", "RSS 订阅"].every((label) =>
    home.includes(label),
  ),
);
check(
  "home has the about teaser",
  /class="profile-card[^"]*is-compact/.test(home),
);
check("home has the complex footer", home.includes("site-footer"));
check(
  "home is built from m3e Web Components",
  [
    "<m3e-card",
    "<m3e-button",
    "<m3e-icon-button",
    "<m3e-chip",
    "<m3e-avatar",
    "<m3e-app-bar",
    "<m3e-tabs",
    "<m3e-tab",
    "<m3e-nav-bar",
    "<m3e-nav-item",
    "<m3e-divider",
    "<m3e-icon",
    "<m3e-shape",
  ].every((tag) => home.includes(tag)),
);
check(
  "home stat cards use the configured expressive shapes",
  ["sunny", "arch", "bun"].every((name) =>
    home.includes(`<m3e-shape class="stat-card__shape" name="${name}"`),
  ),
);
check(
  "stat-card shape boxes stay 1:1 (clip-path not stretched)",
  /\.stat-card\s*\{[^}]*aspect-ratio:\s*1/.test(cssSource) &&
    /\.stat-card__layout\s*\{[^}]*flex-direction:\s*column/.test(cssSource),
);
check(
  "home hero renders animated expressive shape backdrop",
  count(home, /class="expressive-shape[^"]*"/g) >= 4 &&
    home.includes('class="expressive-shapes"'),
);
check(
  "home mounts VitePress local search for the M3E search trigger",
  home.includes("m3e-search-source") && home.includes("VPNavBarSearchButton"),
);
check(
  "m3e-theme wraps the app directly under <body>",
  /<body[^>]*>\s*<m3e-theme id="app-theme"/.test(home) &&
    /<\/m3e-theme>\s*<\/body>/.test(home),
);
check(
  "m3e-theme is injected with the configured scheme",
  [
    'color="#6750A4"',
    'variant="tonal-spot"',
    'contrast="standard"',
    'motion="expressive"',
    "strong-focus",
  ].every((attribute) => home.includes(attribute)),
);
check(
  "theme bootstrap reads saved VitePress dark mode before first paint",
  home.includes('classList.contains("dark")') &&
    home.includes('getElementById("app-theme")'),
);

check(
  "about page has an m3e profile card",
  /<m3e-card[^>]*profile-card/.test(about),
);
check(
  "about page has an independent m3e social row",
  /<nav[^>]*social-links/.test(about) &&
    count(about, /<m3e-(?:button|icon-button)/g) >= 5,
);
check(
  "about page renders the expressive shape backdrop",
  about.includes('class="m3e-about-shapes"') &&
    count(about, /class="expressive-shape[^"]*"/g) >= 4,
);
check(
  "footer social buttons are clipped by m3e shapes",
  /social-link--compact[\s\S]{0,400}<m3e-shape/.test(home),
);
check(
  "about page is not a blog listing",
  !about.includes("vp-blog-list") && !about.includes("vp-blog-card"),
);
check("about page is absent from the feed", !feed.includes("/about"));

check(
  "blog index uses generated plugin cards",
  blog.includes("vp-blog-list") && blog.includes("vp-blog-card"),
);
check("blog index has the browse panel", blog.includes("vp-blog-browse"));
check("blog index has an RSS link", blog.includes("/blog/feed.xml"));

check(
  "every page links the main feed",
  [
    "index.html",
    "about.html",
    "blog/index.html",
    "blog/mdiatribe-vol-1.html",
  ].every((file) =>
    read(file)
      .slice(0, read(file).indexOf("</head>"))
      .includes('rel="alternate"'),
  ),
);
check(
  "post head has Open Graph tags",
  post.includes("og:title") &&
    read("blog/elemenverse-chp-1.html").includes("og:image"),
);
check("post head has a Twitter card", post.includes("twitter:card"));
check(
  "post has plugin byline + newer/older nav",
  post.includes("vp-blog-byline") && post.includes("vp-blog-post-nav"),
);
check(
  "post renders the M3E licence card",
  /<m3e-card[^>]*license-card/.test(post) &&
    post.includes("CC BY 4.0") &&
    /<m3e-button[^>]*license-card__link/.test(post),
);
check(
  "GitHub alerts render with Material icons",
  post.includes("markdown-alert-warning") &&
    post.includes("markdown-alert-title"),
);
const wikilinkerSource = readFileSync(
  join(root, ".vitepress/plugins/wikilinker.ts"),
  "utf8",
);
check(
  "interwiki syntax plugin and its Material styling are wired in",
  existsSync(join(root, ".vitepress/plugins/wikilinker.ts")) &&
    readFileSync(join(root, ".vitepress/config.ts"), "utf8").includes(
      "md.use(interwiki)",
    ) &&
    cssSource.includes(".m3e-interwiki") &&
    cssSource.includes("color: var(--md-sys-color-primary)") &&
    ["public", "menu_book", "travel_explore", "code"].every((name) =>
      cssSource.includes(`content: "${name}"`),
    ),
);
check(
  "GitHub wikilinks map owner/repo and the display label is optional",
  wikilinkerSource.includes("GitHub:") &&
    wikilinkerSource.includes("https://github.com/") &&
    wikilinkerSource.includes("(?:(?:\\||:)([^\\[\\]\\n]+?))?"),
);
check(
  "external links are decorated with favicon + arrow_outward + data-link-preview",
  post.includes("m3e-link m3e-link--external") &&
    post.includes("m3e-link__favicon") &&
    post.includes('name="arrow_outward"') &&
    post.includes(
      'data-link-preview="https://github.com/Ray-T-r/Minecraft-Forbric-mod-loader/issues/39"',
    ),
);
const linkSummaries = JSON.parse(read("link-summaries.json"));
check(
  "link summaries contain <meta> metadata for external links",
  linkSummaries.summaries?.[
    "https://github.com/unnuTechnology/M33EBlog"
  ]?.title?.includes("M33EBlog") &&
    Boolean(
      linkSummaries.summaries?.["https://github.com/unnuTechnology/M33EBlog"]
        ?.description,
    ) &&
    Boolean(
      linkSummaries.summaries?.["https://github.com/unnuTechnology/M33EBlog"]
        ?.image,
    ) &&
    Object.keys(linkSummaries.summaries ?? {}).length >= 3,
);
check(
  "the hover summary card is wired to the m3e component library",
  about.includes("m3e-link-preview") &&
    cssSource.includes("m3e-link-preview__card") &&
    existsSync(join(root, ".vitepress/theme/components/LinkPreview.vue")) &&
    existsSync(join(root, ".vitepress/plugins/link-summary.ts")),
);
check(
  "the summary loading bar is the M3E wavy linear progress indicator",
  cssSource.includes('variant="wavy"') &&
    cssSource.includes("m3e-link-preview__progress"),
);
check(
  "a flat reading-progress bar sits under the header",
  home.includes("m3e-reading-progress") &&
    cssSource.includes('variant="flat"') &&
    existsSync(join(root, ".vitepress/theme/components/ReadingProgress.vue")),
);
check(
  "a wavy-ring IconButton returns to the top",
  home.includes("m3e-back-to-top") &&
    home.includes("arrow_upward") &&
    home.includes("m3e-circular-progress-indicator") &&
    cssSource.includes("position: fixed") &&
    existsSync(join(root, ".vitepress/theme/components/BackToTop.vue")),
);
check(
  "the back-to-top button is an M3E icon button with a wavy progress ring",
  readFileSync(
    join(root, ".vitepress/theme/components/BackToTop.vue"),
    "utf8",
  ).includes("<m3e-icon-button") &&
    readFileSync(
      join(root, ".vitepress/theme/components/BackToTop.vue"),
      "utf8",
    ).includes('variant="wavy"'),
);
const linkPreviewSource = readFileSync(
  join(root, ".vitepress/theme/components/LinkPreview.vue"),
  "utf8",
);
check(
  "the social preview image uses the M3E loading indicator while it loads",
  linkPreviewSource.includes("<m3e-loading-indicator") &&
    linkPreviewSource.includes('variant="contained"') &&
    linkPreviewSource.includes('v-if="!imageLoaded"') &&
    linkPreviewSource.includes("--m3e-loading-indicator-container-shape") &&
    linkPreviewSource.includes("--m3e-card-shape") &&
    linkPreviewSource.includes(
      "--m3e-link-preview-shape: var(--md-sys-shape-corner-large)",
    ) &&
    readFileSync(join(root, ".vitepress/theme/index.ts"), "utf8").includes(
      "@m3e/web/loading-indicator",
    ),
);
check(
  "touch taps on preview links open the card without navigating",
  linkPreviewSource.includes("(hover: none), (pointer: coarse)") &&
    linkPreviewSource.includes("preventDefault") &&
    linkPreviewSource.includes("touchOpened"),
);
check(
  "the preview card's URL sits after the favicon and site label, on one row",
  linkPreviewSource.includes("m3e-link-preview__url") &&
    linkPreviewSource.includes("m3e-link-preview__site") &&
    linkPreviewSource.includes("m3e-link-preview__source") &&
    !/m3e-link-preview__actions[^}]*m3e-link-preview__url/s.test(
      linkPreviewSource,
    ),
);
check(
  "the preview jump action is a pure arrow_forward icon button without text",
  /<m3e-icon-button[\s\S]*?class="m3e-link-preview__jump"[\s\S]*?<m3e-icon name="arrow_forward">/.test(
    linkPreviewSource,
  ) &&
    linkPreviewSource.includes(":aria-label=\"`前往 ${host || url}`\"") &&
    linkPreviewSource.includes('title="前往"') &&
    /<m3e-icon-button[\s\S]*?class="m3e-link-preview__jump"[\s\S]*?>\s*<m3e-icon name="arrow_forward"><\/m3e-icon>\s*<\/m3e-icon-button>/.test(
      linkPreviewSource,
    ) &&
    !/<m3e-button[\s\S]{0,300}?m3e-link-preview__jump/.test(linkPreviewSource),
);
check(
  "the preview panel is clamped inside the viewport on narrow screens",
  linkPreviewSource.includes("VIEWPORT_MARGIN = 16") &&
    linkPreviewSource.includes("function clampPanel()") &&
    linkPreviewSource.includes(":popover-open") &&
    linkPreviewSource.includes('window.addEventListener("resize", clampPanel)') &&
    linkPreviewSource.includes("new ResizeObserver") &&
    linkPreviewSource.includes("panelResizeObserver?.disconnect()"),
);
check(
  "the preview panel clamp accounts for the document scroll offset",
  linkPreviewSource.includes("const scrollX = window.scrollX") &&
    linkPreviewSource.includes("const scrollY = window.scrollY") &&
    linkPreviewSource.includes("document.documentElement.clientWidth") &&
    linkPreviewSource.includes("document.documentElement.clientHeight") &&
    linkPreviewSource.includes("const minTop = scrollY + VIEWPORT_MARGIN") &&
    linkPreviewSource.includes("const maxTop = Math.max(") &&
    !linkPreviewSource.includes("window.innerWidth - width - VIEWPORT_MARGIN"),
);
check(
  "home recent posts are a CSS-columns masonry instead of a grid",
  /\.post-grid\s*\{[^}]*column-count:\s*3/s.test(cssSource) &&
    /\.post-grid\s*>\s*\*\s*\{[^}]*break-inside:\s*avoid/s.test(cssSource) &&
    /\.post-grid\s*\{[^}]*column-gap:\s*var\(--md-sys-measurement-space250\)/s.test(
      cssSource,
    ) &&
    !/\.post-grid\s*\{[^}]*grid-template-columns/s.test(cssSource) &&
    /@media \(max-width: 1180px\)\s*\{\s*\.post-grid\s*\{[^}]*column-count:\s*2/s.test(
      cssSource,
    ) &&
    /@media \(max-width: 720px\)\s*\{\s*\.post-grid\s*\{[^}]*column-count:\s*1/s.test(
      cssSource,
    ) &&
    !/\.is-featured\s*\{[^}]*grid-column:\s*span 2/s.test(cssSource),
);
check(
  "the latest section keeps a clear gap below the hero border",
  /\.home-posts\s*\{[^}]*padding-block-start:\s*var\(--md-sys-measurement-space700\)/s.test(
    cssSource,
  ) &&
    /@media \(max-width: 560px\)[\s\S]*?\.home-posts\s*\{[^}]*padding-block-start:\s*var\(--md-sys-measurement-space500\)/s.test(
      cssSource,
    ),
);
check(
  "callout text and links inherit the variant's on-container colour",
  /\.vp-doc m3e-callout\[variant="primary"\]\s*\{[^}]*--m3e-callout-link-color:\s*var\(--md-sys-color-on-primary-container\)/s.test(
    cssSource,
  ) &&
    /\.vp-doc m3e-callout\[variant="secondary"\]\s*\{[^}]*--m3e-callout-link-color:\s*var\(--md-sys-color-on-secondary-container\)/s.test(
      cssSource,
    ) &&
    /\.vp-doc m3e-callout\[variant="tertiary"\]\s*\{[^}]*--m3e-callout-link-color:\s*var\(--md-sys-color-on-tertiary-container\)/s.test(
      cssSource,
    ) &&
    /\.vp-doc m3e-callout\[variant="error"\]\s*\{[^}]*--m3e-callout-link-color:\s*var\(--md-sys-color-on-error-container\)/s.test(
      cssSource,
    ) &&
    /\.vp-doc m3e-callout p,\s*\.vp-doc m3e-callout li,\s*\.vp-doc m3e-callout strong[\s\S]*?\{[^}]*color:\s*inherit/s.test(
      cssSource,
    ) &&
    /\.vp-doc m3e-callout a,\s*\.vp-doc m3e-callout\.custom-block a\s*\{[^}]*color:\s*var\(--m3e-callout-link-color\)/s.test(
      cssSource,
    ) &&
    /\.vp-doc m3e-callout a:hover,\s*\.vp-doc m3e-callout\.custom-block a:hover\s*\{[^}]*opacity:\s*1/s.test(
      cssSource,
    ),
);
check(
  "VitePress container chrome is reset on callout hosts",
  /\.vp-doc m3e-callout\.custom-block\s*\{[^}]*padding:\s*0/s.test(cssSource) &&
    /\.vp-doc m3e-callout\.custom-block\s*\{[^}]*border:\s*0/s.test(
      cssSource,
    ) &&
    /\.vp-doc m3e-callout\.custom-block\s*\{[^}]*background:\s*transparent/s.test(
      cssSource,
    ) &&
    /\.vp-doc m3e-callout :not\(pre\) > code,\s*\.vp-doc m3e-callout\.custom-block :not\(pre\) > code\s*\{[^}]*background:\s*var\(--md-sys-color-surface-container-high\)/s.test(
      cssSource,
    ),
);
check(
  "container titles render in isolation from the blog plugin byline/nav",
  readFileSync(join(root, ".vitepress/plugins/md-components.ts"), "utf8").includes(
    "function titleEnv(env: any)",
  ) &&
    readFileSync(join(root, ".vitepress/plugins/md-components.ts"), "utf8").includes(
      "md.renderInline(md.utils.escapeHtml(title), titleEnv(env))",
    ),
);
check(
  "inline link favicons never use Google's s2 endpoint",
  !post.includes("google.com/s2/favicons") &&
    !post.includes("gstatic.com/favicon") &&
    existsSync(join(root, ".vitepress/plugins/favicon.ts")) &&
    readFileSync(join(root, ".vitepress/plugins/favicon.ts"), "utf8").includes(
      "icons.duckduckgo.com",
    ) &&
    existsSync(join(root, ".vitepress/theme/utils/installLinkFavicons.ts")),
);
check(
  "the preview card falls back through the same favicon candidate chain",
  linkPreviewSource.includes("faviconCandidates") &&
    linkPreviewSource.includes("onFaviconError") &&
    linkPreviewSource.includes("faviconFailed"),
);
check(
  "smooth anchor scrolling pins the clicked outline entry until the glide settles",
  cssSource.includes("m3e-outline--locked") &&
    cssSource.includes("m3e-outline-link--target") &&
    existsSync(
      join(root, ".vitepress/theme/utils/installOutlineScrollLock.ts"),
    ),
);
check(
  "reading progress is shared and eases toward the scroll target",
  existsSync(
    join(root, ".vitepress/theme/composables/useReadingProgress.ts"),
  ) &&
    readFileSync(
      join(root, ".vitepress/theme/composables/useReadingProgress.ts"),
      "utf8",
    ).includes("requestAnimationFrame(tick)") &&
    readFileSync(
      join(root, ".vitepress/theme/composables/useReadingProgress.ts"),
      "utf8",
    ).includes("displayed += delta"),
);
check(
  "package uses @m3e/web and no longer depends on verve-tokens",
  packageJson.dependencies?.["@m3e/web"] === "2.14.1" &&
    !packageJson.dependencies?.["verve-tokens"] &&
    !packageJson.devDependencies?.["verve-tokens"],
);
check(
  "old color/token generator and custom M3Button files are removed",
  !existsSync(join(root, "scripts/generate-theme.mjs")) &&
    !existsSync(join(root, ".vitepress/theme/styles/tokens.css")) &&
    !existsSync(join(root, ".vitepress/theme/components/M3Button.vue")) &&
    !existsSync(join(root, "node_modules/verve-tokens")),
);
check(
  "theme bridge overrides both :root and html.dark",
  /:root,\s*html\.dark\s*\{/.test(cssSource) &&
    cssSource.includes("--vp-c-bg: var(--md-sys-color-surface)"),
);
check(
  "old spacing, type, motion and shape aliases are gone from source",
  !cssSource.includes("--md-sys-spacing-") &&
    !cssSource.includes("--md-sys-motion-spring-expressive-") &&
    !/--md-sys-typescale-[a-z-]+(?<!font)-weight\b/.test(cssSource) &&
    !cssSource.includes("--m3e-shape-morph-") &&
    !cssSource.includes(".m3-button"),
);
check(
  "emphasized font weights have a real fallback definition",
  [
    "display-medium",
    "headline-large",
    "headline-medium",
    "title-large",
    "title-medium",
    "label-large",
    "label-medium",
  ].every((step) =>
    cssSource.includes(`--md-sys-typescale-emphasized-${step}-font-weight`),
  ),
);
check(
  "components consume native m3e measurement, type and spring tokens",
  cssSource.includes("--md-sys-measurement-space100") &&
    cssSource.includes("--md-sys-typescale-body-large-font-size") &&
    cssSource.includes("--md-sys-motion-spring-fast-effects") &&
    cssSource.includes("--md-sys-motion-spring-fast-spatial"),
);
check(
  "shape morphs avoid overshooting radius easing",
  cssSource.includes("--md-sys-motion-spring-fast-effects") &&
    !cssSource.includes(
      "border-radius var(--md-sys-motion-spring-expressive-spatial",
    ),
);
check(
  "first-paint Material roles are generated with zero-specificity fallback selectors",
  existsSync(join(root, ".vitepress/theme/styles/fallback-colors.css")) &&
    readFileSync(
      join(root, ".vitepress/theme/styles/fallback-colors.css"),
      "utf8",
    ).includes(":where(:root)") &&
    readFileSync(
      join(root, ".vitepress/theme/styles/fallback-colors.css"),
      "utf8",
    ).includes(":where(html.dark)") &&
    home.includes('id="m3e-theme-fallback"') &&
    home.includes("--md-sys-color-surface: #fdf7fe"),
);
check(
  "fallback palette generator and dev provider safety net exist",
  existsSync(join(root, "scripts/generate-fallback-theme.mjs")) &&
    existsSync(join(root, ".vitepress/theme/utils/ensureM3ETheme.ts")) &&
    packageJson.scripts["theme:fallback"] ===
      "tsx scripts/generate-fallback-theme.mjs",
);
check(
  "local search dialog is themed with Material roles",
  cssSource.includes("body > .VPLocalSearchBox .shell") &&
    cssSource.includes("body > .VPLocalSearchBox .result.selected"),
);
check(
  "subscribe dialog spacing is token-based",
  cssSource.includes("dialog.vp-blog-subscribe .vp-blog-subscribe__hint") &&
    cssSource.includes("dialog.vp-blog-subscribe .vp-blog-subscribe__links"),
);
check(
  "outline curtain does not paint over the footer",
  cssSource.includes(".VPDoc .aside-curtain"),
);
check(
  "smooth scrolling is enabled and reduced motion turns it back off",
  cssSource.includes("scroll-behavior: smooth") &&
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*scroll-behavior: auto/.test(
      cssSource,
    ),
);
check(
  "mobile hero keeps punctuation with the accent and clears bottom nav",
  cssSource.includes(".hero__title-line") &&
    cssSource.includes(
      "padding-block-end: calc(80px + env(safe-area-inset-bottom, 0px))",
    ),
);

const jsFiles = walk(join(dist, "assets")).filter((file) =>
  file.endsWith(".js"),
);
const clientJs = jsFiles.map((file) => readFileSync(file, "utf8")).join("\n");
check(
  "one-liner data is local",
  Array.isArray(oneLiners.quotes) && oneLiners.quotes.length > 0,
);
check(
  "no external hitokoto API remains",
  !clientJs.includes("v1.hitokoto.cn") &&
    !clientJs.includes("https://hitokoto"),
);
check(
  "m3e-theme runtime is included in the client bundle",
  clientJs.includes("m3e-theme") && clientJs.includes("--md-sys-color-surface"),
);

check("a per-blog RSS feed exists", existsSync(join(dist, "blog/feed.xml")));
check("feed contains all nine public posts", count(feed, /<item>/g) === 9);

const cssFiles = walk(join(dist, "assets")).filter((file) =>
  file.endsWith(".css"),
);
const css = cssFiles.map((file) => readFileSync(file, "utf8")).join("\n");
const fontFaces = [
  ...css.matchAll(/@font-face\s*\{[^}]*font-family:\s*([^;}]+)/g),
].map((match) => match[1].trim());
check(
  "does not declare Inter in @font-face",
  !fontFaces.some((face) => /Inter/i.test(face)),
);
check(
  "declares Google Sans Flex Variable",
  fontFaces.some((face) => face.includes("Google Sans Flex Variable")),
);
check(
  "declares Noto Sans SC Variable",
  fontFaces.some((face) => face.includes("Noto Sans SC Variable")),
);
check(
  "uses the Material Symbols icon font",
  fontFaces.some((face) => face.includes("Material Symbols")),
);
check(
  "declares Maple Mono CN as the code monospace font",
  fontFaces.some((face) => face.includes("Maple Mono CN")) &&
    cssSource.includes('"Maple Mono CN"') &&
    packageJson.dependencies?.["@automann/maple-mono-cn"] === "7.9.2",
);

check(
  "the monospace face enables the requested variation features by default",
  [
    "calt",
    "zero",
    "cv01",
    "cv02",
    "cv03",
    "cv05",
    "cv08",
    "cv09",
    "cv63",
    "cv64",
    "cv65",
    "cv66",
    "ss03",
    "ss07",
    "ss08",
  ].every((feature) => cssSource.includes(`"${feature}"`)),
);

check(
  "GFM checkboxes are replaced with the M3E checkbox component",
  readFileSync(
    join(root, ".vitepress/plugins/md-components.ts"),
    "utf8",
  ).includes("m3e-checkbox") &&
    readFileSync(join(root, ".vitepress/theme/index.ts"), "utf8").includes(
      "@m3e/web/checkbox",
    ) &&
    cssSource.includes("ul.task-list-container") &&
    cssSource.includes("m3e-checkbox.task-list-item-checkbox") &&
    cssSource.includes(".task-list-item-label"),
);

check(
  "GitHub alerts and containers are replaced with the M3E callout component",
  readFileSync(
    join(root, ".vitepress/plugins/md-components.ts"),
    "utf8",
  ).includes("m3e-callout") &&
    readFileSync(join(root, ".vitepress/theme/index.ts"), "utf8").includes(
      "@m3e/web/callout",
    ),
);

check(
  "the home has a cover-image carousel built from the M3E carousel",
  home.includes("m3e-carousel") &&
    home.includes("home-carousel") &&
    existsSync(join(root, ".vitepress/theme/components/HomeCarousel.vue")) &&
    readFileSync(join(root, ".vitepress/theme/index.ts"), "utf8").includes(
      "@m3e/web/carousel",
    ),
);

check(
  "the blog pagination is upgraded to the M3E paginator",
  existsSync(join(root, ".vitepress/theme/components/BlogPaginator.vue")) &&
    blog.includes("vp-blog-pagination") &&
    readFileSync(
      join(root, ".vitepress/theme/components/BlogPaginator.vue"),
      "utf8",
    ).includes("m3e-paginator"),
);

check(
  "the blog browse panel gets spring animations",
  existsSync(
    join(root, ".vitepress/theme/components/BlogBrowseAnimations.vue"),
  ) &&
    cssSource.includes("m3e-blog-tab-mask") &&
    cssSource.includes("m3e-is-open"),
);

check(
  "blog cards use the home PostCard look in a masonry list with uniform gaps",
  cssSource.includes("column-count: 3") &&
    cssSource.includes("break-inside: avoid") &&
    cssSource.includes("aspect-ratio: 16 / 9") &&
    cssSource.includes("margin-block-end: var(--md-sys-measurement-space250)") &&
    /vp-blog-card__image img[^}]*margin: 0/s.test(cssSource),
);

check(
  "blog cards default to at most ten posts per page",
  readFileSync(join(root, ".vitepress/config.ts"), "utf8").includes(
    "pageSize: 10",
  ) &&
    readFileSync(join(root, "docs/blog/index.md"), "utf8").includes(
      "pageSize: 10",
    ),
);

check(
  "internal page transitions show the M3E loading indicator",
  existsSync(
    join(root, ".vitepress/theme/components/PageLoadingIndicator.vue"),
  ) &&
    readFileSync(
      join(root, ".vitepress/theme/components/PageLoadingIndicator.vue"),
      "utf8",
    ).includes("onBeforeRouteChange") &&
    readFileSync(
      join(root, ".vitepress/theme/components/PageLoadingIndicator.vue"),
      "utf8",
    ).includes("<m3e-loading-indicator"),
);

check(
  "Giscus is wired with a generated theme",
  existsSync(join(root, ".vitepress/theme/components/Giscus.vue")) &&
    existsSync(join(root, "docs/public/giscus-theme.css")) &&
    readFileSync(
      join(root, ".vitepress/theme/components/Giscus.vue"),
      "utf8",
    ).includes("giscus.app/client.js") &&
    readFileSync(join(root, ".vitepress/config.ts"), "utf8").includes(
      "giscus:",
    ),
);

check(
  "the theme generator also produces Giscus colors",
  readFileSync(
    join(root, "scripts/generate-fallback-theme.mjs"),
    "utf8",
  ).includes("giscus-theme.css") &&
    packageJson.scripts?.theme === "tsx scripts/generate-fallback-theme.mjs",
);

check(
  "the licence card uses Creative Commons icons and tighter spacing",
  existsSync(join(root, ".vitepress/theme/components/LicenseCard.vue")) &&
    readFileSync(
      join(root, ".vitepress/theme/components/LicenseCard.vue"),
      "utf8",
    ).includes("/licenses/") &&
    cssSource.includes(".license-card__inner") &&
    existsSync(join(root, "docs/public/licenses/cc.svg")),
);

check(
  "the licence icon wrapper hugs its marks instead of a fixed 48px box",
  /\.license-card__icons\s*\{[^}]*inline-size:\s*fit-content/s.test(
    cssSource,
  ) &&
    /\.license-card__icons\s*\{[^}]*padding:\s*var\(--md-sys-measurement-space150\)/s.test(
      cssSource,
    ) &&
    !/\.license-card__icons\s*\{[^}]*inline-size:\s*48px/s.test(cssSource) &&
    !/\.license-card__icons\s*\{[^}]*block-size:\s*48px/s.test(cssSource) &&
    /\.license-card__cc-icon\s*\{[^}]*flex:\s*none/s.test(cssSource) &&
    /\.license-card__icon\s*\{[^}]*background:\s*transparent/s.test(cssSource),
);

check(
  "hero and about backgrounds are randomised per render",
  readFileSync(
    join(root, ".vitepress/theme/components/ExpressiveShapeField.vue"),
    "utf8",
  ).includes("Math.random"),
);

check(
  "header and footer brands are plain hyperlinks",
  readFileSync(
    join(root, ".vitepress/theme/components/M3ENavBar.vue"),
    "utf8",
  ).includes('slot="leading"') &&
    readFileSync(
      join(root, ".vitepress/theme/components/M3ENavBar.vue"),
      "utf8",
    ).includes("<a") &&
    readFileSync(
      join(root, ".vitepress/theme/components/SiteFooter.vue"),
      "utf8",
    ).includes("<a") &&
    readFileSync(
      join(root, ".vitepress/theme/components/SiteFooter.vue"),
      "utf8",
    ).includes("site-footer__logo"),
);

check(
  "interwiki links get the trailing arrow_outward icon like external links",
  wikilinkerSource.includes("m3e-link__label") &&
    wikilinkerSource.includes("m3e-link__arrow") &&
    wikilinkerSource.includes('name="arrow_outward"') &&
    cssSource.includes("a.m3e-interwiki .m3e-link__arrow"),
);

check(
  "mobile fenced code blocks stay inside the page gutter",
  /\.vp-doc div\[class\*="language-"\],\s*\.vp-block\s*\{[^}]*margin-inline:\s*0/s.test(
    cssSource,
  ),
);

const giscusGeneratorSource = readFileSync(
  join(root, "scripts/generate-fallback-theme.mjs"),
  "utf8",
);
check(
  "the Giscus palette uses matched Material role pairs",
  giscusGeneratorSource.includes('["--color-fg-default", "on_surface"]') &&
    giscusGeneratorSource.includes('["--color-border-default", "outline_variant"]') &&
    giscusGeneratorSource.includes('["--color-prettylights-syntax-string", "primary"]') &&
    giscusGeneratorSource.includes('["--color-prettylights-syntax-variable", "secondary"]') &&
    !giscusGeneratorSource.includes('["--color-fg-default", "on_background"]'),
);
check(
  "the Giscus theme defines its utility aliases and per-scheme files",
  read("giscus-theme.css").includes(
    "--color-text-secondary: var(--color-fg-muted);",
  ) &&
    read("giscus-theme.css").includes("--color-text-primary: var(--color-fg-default);") &&
    existsSync(join(root, "docs/public/giscus-theme-light.css")) &&
    existsSync(join(root, "docs/public/giscus-theme-dark.css")) &&
    readFileSync(
      join(root, ".vitepress/theme/components/Giscus.vue"),
      "utf8",
    ).includes("isDark") &&
    readFileSync(join(root, ".vitepress/config.ts"), "utf8").includes(
      "Access-Control-Allow-Origin",
    ),
);

if (failed > 0) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}

console.log("\nAll checks passed.");
