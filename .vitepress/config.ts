import { defineConfig, type DefaultTheme } from "vitepress";
import { withBlog } from "@binarynoir/vitepress-blog/vitepress";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import mathjax3 from "markdown-it-mathjax3";
import githubAlerts from "markdown-it-github-alerts";
import { resolveM3EConfig } from "./theme/config/defaults.ts";
import { M3E_THEME_ID, m3eTheme } from "./theme/config/material-theme.ts";
import type { DeepPartial, M3EConfig } from "./theme/types/site-config.ts";
import { interwiki } from "./plugins/wikilinker.ts";
import { linkDecorator } from "./plugins/link-decorator.ts";
import { linkSummaryApi } from "./plugins/link-summary.ts";
import { mdComponents } from "./plugins/md-components.ts";

// VitePress site-level values. `sitemap.hostname` is the single source for the
// absolute URL; the blog plugin receives the same value.
const siteUrl = "https://mm666.qzz.io";
const siteTitle = "MMSite";
const siteDescription = "MacrosMeng's Site";
// Root site / custom domain: "/". GitHub Pages project site: "/repo-name/".
const base = process.env.VP_BASE || "/";

/**
 * `theme:fallback` pre-computes the same Material roles m3e-theme publishes at
 * runtime. The generated selectors use :where() so the runtime's adopted
 * `html { … }` stylesheet always wins, while first paint, slow networks and
 * no-JS readers get the complete light/dark palette.
 */
const fallbackColors = readFileSync(
  resolve(process.cwd(), ".vitepress/theme/styles/fallback-colors.css"),
  "utf8",
);

/**
 * Put m3e-theme directly under <body> so it can publish the Material tokens on
 * <html>. That also reaches teleported dialogs, which would miss a provider
 * nested inside the Vue app. The inline one-liner applies the saved VitePress
 * appearance before first paint; ThemeSync keeps both frameworks in step later.
 */
function injectM3ETheme(html: string) {
  const attributes = [
    `id="${M3E_THEME_ID}"`,
    `color="${m3eTheme.color}"`,
    `variant="${m3eTheme.variant}"`,
    `contrast="${m3eTheme.contrast}"`,
    `motion="${m3eTheme.motion}"`,
    'scheme="light"',
    "strong-focus",
  ].join(" ");
  const schemeScript = `<script>(function(){var t=document.getElementById("app-theme");if(t)t.setAttribute("scheme",document.documentElement.classList.contains("dark")?"dark":"light")})()</script>`;

  return html
    .replace(
      /<body([^>]*)>/i,
      `<body$1><m3e-theme ${attributes}>${schemeScript}`,
    )
    .replace(/<\/body>/i, "</m3e-theme></body>");
}

const alertIcon = (name: string) =>
  `<span class="material-symbols-outlined" aria-hidden="true">${name}</span>`;

const githubAlertOptions = {
  titles: {
    note: "注意",
    tip: "提示",
    important: "重要",
    warning: "警告",
    caution: "小心",
  },
  icons: {
    note: alertIcon("info"),
    tip: alertIcon("lightbulb"),
    important: alertIcon("priority_high"),
    warning: alertIcon("warning"),
    caution: alertIcon("dangerous"),
  },
};

/** MathJax CHTML / MathML elements are HTML, not Vue components. */
const mathElements = new Set([
  "math",
  "semantics",
  "annotation",
  "annotation-xml",
  "mrow",
  "mi",
  "mo",
  "mn",
  "ms",
  "mtext",
  "mspace",
  "msup",
  "msub",
  "msubsup",
  "mfrac",
  "msqrt",
  "mroot",
  "mstyle",
  "merror",
  "mpadded",
  "mphantom",
  "mfenced",
  "menclose",
  "mtable",
  "mtr",
  "mtd",
  "mlabeledtr",
  "maction",
  "mglyph",
  "mprescripts",
  "none",
  "mmultiscripts",
]);

const isMathElement = (tag: string) =>
  tag.startsWith("mjx-") || mathElements.has(tag);

/** MathJax elements and m3e's platform-native Web Components are not Vue components. */
const isCustomElement = (tag: string) =>
  tag.startsWith("m3e-") || isMathElement(tag);

const blogLabels = {
  by: "作者",
  published: "发布于",
  updated: "更新于",
  dateTime: "{date} {time}",
  readingTime: "约 {n} 分钟",
  newer: "更新一篇",
  older: "更早一篇",
  allPosts: "查看全部文章",
  draft: "草稿",
  pinned: "置顶",
  announcement: "公告",
  announcements: "公告",
  announcementCount: "{n} 条公告",
  dismiss: "关闭",
  noPosts: "还没有文章。",
  undated: "未标注日期",
  browse: "筛选文章",
  all: "全部",
  moreCategories: "更多",
  date: "日期",
  allTime: "全部时间",
  categories: "分类",
  tags: "标签",
  archive: "归档",
  tag: "标签",
  postCount: "{n} 篇文章",
  postCountOne: "{n} 篇文章",
  noMatches: "没有符合条件的文章。",
  removeFilter: "移除筛选：{filter}",
  showAll: "显示全部文章",
  more: "还有 {n} 个",
  less: "收起",
  filter: "筛选 {row}",
  noFilterMatches: "没有匹配项。",
  previous: "上一页",
  next: "下一页",
  pages: "分页",
  subscribe: "订阅",
  rssFeed: "RSS 订阅",
  subscribeTo: "订阅 {blog}",
  subscribeHint: "把下面的地址复制到你的阅读器。",
  feedAddress: "Feed 地址",
  copy: "复制",
  copied: "已复制",
  openInReader: "在阅读器中打开",
  viewFeed: "查看 Feed",
  aboutFeeds: "什么是 Feed？",
  close: "关闭",
};

/**
 * Markdown-it has no table wrapper token, so add one. This keeps the native
 * table layout intact on desktop and gives narrow screens a scroll container
 * instead of letting the table widen the whole page.
 */
function wrapMarkdownTables(md: any) {
  const defaultOpen = md.renderer.rules.table_open;
  const defaultClose = md.renderer.rules.table_close;

  md.renderer.rules.table_open = (
    tokens: any[],
    idx: number,
    options: any,
    env: any,
    self: any,
  ) =>
    `<div class="m3e-table-wrapper">${
      defaultOpen
        ? defaultOpen(tokens, idx, options, env, self)
        : self.renderToken(tokens, idx, options)
    }`;

  md.renderer.rules.table_close = (
    tokens: any[],
    idx: number,
    options: any,
    env: any,
    self: any,
  ) =>
    `${
      defaultClose
        ? defaultClose(tokens, idx, options, env, self)
        : self.renderToken(tokens, idx, options)
    }</div>`;
}

/**
 * Site content and home-page configuration.
 *
 * Every field is optional at the type level because the theme merges this
 * object with its defaults, so you can override only what you need:
 * `m3e: { socials: [...] }`.
 */
const m3eConfig = {
  authors: {
    meng: { name: "MacrosMeng", url: `${siteUrl}/about` },
  },
  profile: {
    name: "MacrosMeng",
    handle: "Designer & Developer",
    role: "苦逼学生一枚",
    avatar: "/AvatarMexy.png",
    bio: "The people who are crazy to think they can change the world, are the ones who do. —— Think Different, Apple",
    location: "Suzhou, China",
    skills: [
      "Python",
      "Flutter",
      "Dart",
      "M3E",
      "VitePress",
      "Figma",
      "Cavalry",
      "CapCut",
      "Web",
      "Affinity",
    ],
    cta: {
      label: "认识我",
      href: "/about",
    },
  },
  socials: [
    {
      label: "GitHub",
      handle: "@MacroMeng",
      href: "https://github.com/MacroMeng",
      icon: "code",
      navIcon: "github",
    },
    {
      label: "Email",
      handle: "meng-yc@outlook.com",
      href: "mailto:meng-yc@outlook.com",
      icon: "mail",
    },
    {
      label: "RSS",
      handle: "订阅博客",
      href: "/blog/feed.xml",
      icon: "rss_feed",
      navIcon: "rss",
    },
    {
      label: "BiliBili",
      handle: "@MacrosM",
      href: "https://space.bilibili.com/1720926015",
      icon: "videocam",
      navIcon: "bilibili",
    },
  ],
  home: {
    hero: {
      eyebrowIcon: "flare",
      eyebrow: "WHERE THOUGHTS LIVE.",
      titleLead: "Think",
      titleAccent: "Different",
      titleTail: "",
      description:
        "欢迎来到 MMSite。即刻开始阅读，或者看看关于页面，详细了解我的信息。",
      actions: [
        {
          label: "开始阅读",
          href: "/blog/",
          icon: "article",
          variant: "filled",
          size: "medium",
        },
        {
          label: "关于我",
          href: "/about",
          icon: "person",
          variant: "outlined",
          size: "medium",
        },
      ],
      asideLabel: "站点速览",
      stats: [
        {
          icon: "edit_note",
          value: "{postCount}",
          label: "篇公开笔记",
          tone: "primary",
          shape: "sunny",
        },
        {
          icon: "interests",
          value: "M3E",
          label: "Material 3 Expressive",
          tone: "tertiary",
          shape: "arch",
        },
        {
          icon: "rss_feed",
          value: "RSS 订阅",
          label: "订阅全部文章",
          href: "/blog/feed.xml",
          tone: "surface",
          shape: "bun",
        },
      ],
    },
    latest: {
      eyebrow: "LATEST NOTES",
      title: "最近更新内容",
      limit: 7,
      action: {
        label: "查看全部",
        href: "/blog/",
        icon: "arrow_forward",
        variant: "text",
      },
      empty: "咕咕咕！这里还没有文章。",
    },
    about: {
      eyebrow: "ABOUT",
      title: "关于站点",
      body: "感谢 CF 大善人、Material Design、VitePress 和大肥鱼对这个站点的支持！",
      action: {
        label: "给个 Star？",
        href: "https://github.com/MacroMeng/MMBlog",
        icon: "star",
        variant: "outlined",
      },
    },
  },
  footer: {
    since: 2024,
    icp: "",
    links: [
      { label: "文章", href: "/blog/" },
      { label: "关于", href: "/about" },
      { label: "RSS", href: "/blog/feed.xml" },
    ],
    socialsLabel: "页脚社交链接",
    builtWith: "Built with M33EBlog",
    copyrightSuffix: "Code in MPL 2.0, Content in CC-BY 4.0",
  },
  oneLiner: {
    source: "/hitokoto.json",
    label: "今日一言",
    offlineLabel: "（离线句子）",
    refreshLabel: "换一句",
    loadingLabel: "正在获取新句子",
    fallback: {
      text: "你知道太多了。",
      from: "🤫",
    },
  },
  giscus: {
    repo: "MacroMeng/MMBlog",
    repoId: "R_kgDOUBGcsg",
    category: "General",
    categoryId: "DIC_kwDOUBGcss4DN5jq",
    mapping: "pathname",
    themeUrl: "/giscus-theme.css",
  },
} satisfies DeepPartial<M3EConfig>;

const m3e = resolveM3EConfig(m3eConfig);
const { authors } = m3e;

const navSocialLinks = m3e.socials.flatMap((social) => {
  if (!social.navIcon) return [];
  return [
    {
      icon: social.navIcon,
      link: social.href,
      ariaLabel: social.label,
      ...(social.href.startsWith("http") ? {} : { target: "_self" }),
    },
  ];
});

const blogOptions = {
  siteUrl,
  authors,
  defaultAuthor: "MacrosMeng",
  locale: "zh-CN",
  timeZone: "Asia/Shanghai",
  dateFormat: { dateStyle: "long" as const },
  timeFormat: {
    hour: "2-digit" as const,
    minute: "2-digit" as const,
  },
  wordsPerMinute: 220,
  byline: true,
  cover: true,
  postNav: true,
  feedLimit: 20,
  pageSize: 10,
  rssLink: true,
  labels: blogLabels,
};

export default withBlog(
  defineConfig({
    lang: "zh-CN",
    title: siteTitle,
    titleTemplate: `:title · ${siteTitle}`,
    description: siteDescription,
    base,
    srcDir: "docs",
    cleanUrls: true,
    sitemap: { hostname: siteUrl },
    head: [
      ["link", { rel: "icon", type: "image/svg+xml", href: "/Geo.jpg" }],
      ["meta", { name: "author", content: m3e.profile.name }],
      ["meta", { name: "format-detection", content: "telephone=no" }],
      ["style", { id: "m3e-theme-fallback" }, fallbackColors],
    ],
    markdown: {
      // A single Catppuccin Mocha theme keeps code blocks on one known dark
      // surface in both light and dark page modes.
      theme: "catppuccin-mocha",
      config(md) {
        md.use(mathjax3);
        md.use(githubAlerts, githubAlertOptions);
        md.use(mdComponents);
        md.use(interwiki);
        md.use(linkDecorator);
        wrapMarkdownTables(md);
      },
      image: { lazyLoading: true },
    },
    vite: {
      // GET /api/link-summary?url=… — reads the target page's <meta> tags for
      // the hover card. Static builds use docs/public/link-summaries.json.
      plugins: [linkSummaryApi()],
      // Giscus' iframe (https://giscus.app) loads /giscus-theme.css as a
      // cross-origin stylesheet; allow it in dev and preview too.
      server: {
        headers: { "Access-Control-Allow-Origin": "*" },
      },
      preview: {
        headers: { "Access-Control-Allow-Origin": "*" },
      },
    },
    vue: {
      template: {
        compilerOptions: {
          isCustomElement,
        },
      },
    },
    transformHtml: injectM3ETheme,
    themeConfig: {
      logo: "/Geo.jpg",
      nav: [
        { text: "首页", link: "/" },
        { text: "博客", link: "/blog/" },
        { text: "关于", link: "/about" },
      ],
      socialLinks: navSocialLinks,
      m3e,
      search: {
        provider: "local",
        options: {
          translations: {
            button: {
              buttonText: "搜索",
              buttonAriaLabel: "搜索文章",
            },
            modal: {
              displayDetails: "显示详情",
              resetButtonTitle: "清除",
              backButtonTitle: "返回",
              noResultsText: "没有找到结果",
              footer: {
                selectText: "选择",
                navigateText: "切换",
                closeText: "关闭",
              },
            },
          },
        },
      },
      outline: {
        level: [2, 3],
        label: "本页目录",
      },
      docFooter: {
        prev: "上一篇",
        next: "下一篇",
      },
      lastUpdated: false,
      returnToTopLabel: "回到顶部",
      sidebarMenuLabel: "菜单",
      darkModeSwitchLabel: "外观",
      lightModeSwitchTitle: "切换到浅色模式",
      darkModeSwitchTitle: "切换到深色模式",
      skipToContentLabel: "跳到正文",
      // Replaced by the site's own link decorator (favicon + arrow_outward).
      externalLinkIcon: false,
    } as DefaultTheme.Config & { m3e: DeepPartial<M3EConfig> },
  }),
  blogOptions,
);
