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
const post = read("blog/hello-m3e.html");
const math = read("blog/markdown-and-math.html");
const feed = read("blog/feed.xml");
const oneLiners = JSON.parse(read("one-liners.json"));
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
  ["篇公开笔记", "Material 3 Expressive", "RSS 已开启"].every((label) =>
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
  ["index.html", "about.html", "blog/index.html", "blog/hello-m3e.html"].every(
    (file) =>
      read(file)
        .slice(0, read(file).indexOf("</head>"))
        .includes('rel="alternate"'),
  ),
);
check(
  "post head has Open Graph tags",
  post.includes("og:title") && post.includes("og:image"),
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
check("math post contains MathJax output", math.includes("mjx-container"));
check(
  "markdown tables use the responsive wrapper",
  math.includes('class="m3e-table-wrapper"'),
);
check(
  "GitHub alerts render with Material icons",
  [
    "markdown-alert-note",
    "markdown-alert-tip",
    "markdown-alert-warning",
    "markdown-alert-caution",
  ].every((name) => math.includes(name)) &&
    math.includes("markdown-alert-title"),
);
check(
  "VitePress custom containers share the callout styling",
  math.includes('class="tip custom-block"'),
);
check(
  "code blocks use Catppuccin Mocha",
  math.includes("catppuccin-mocha") && math.includes("#1e1e2e"),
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
  "page scrolling does not re-trigger the outline marker",
  cssSource.includes("scroll-behavior: auto"),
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
check("no external hitokoto API remains", !clientJs.includes("hitokoto"));
check(
  "m3e-theme runtime is included in the client bundle",
  clientJs.includes("m3e-theme") && clientJs.includes("--md-sys-color-surface"),
);

check("a per-blog RSS feed exists", existsSync(join(dist, "blog/feed.xml")));
check("feed contains the three public posts", count(feed, /<item>/g) === 3);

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

if (failed > 0) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}

console.log("\nAll checks passed.");
