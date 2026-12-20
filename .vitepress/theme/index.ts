import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import { useBlog } from "@binarynoir/vitepress-blog/client";

// Self-hosted UI fonts (Fontsource). No Inter is imported anywhere.
// import "@fontsource-variable/google-sans-flex"; // Use custom CSS import instead for more axises
import "@fontsource-variable/noto-sans-sc";
// Maple Mono CN is the code monospace face (covers CJK).
import "@automann/maple-mono-cn/regular.css";

// Material Symbols (outlined) — the Material icon library.
import "material-symbols/outlined.css";

// Official M3E Web Components. Only the modules used by the site are imported.
import "@m3e/web/theme";
import "@m3e/web/icon";
import "@m3e/web/button";
import "@m3e/web/icon-button";
import "@m3e/web/card";
import "@m3e/web/avatar";
import "@m3e/web/chips";
import "@m3e/web/divider";
import "@m3e/web/app-bar";
import "@m3e/web/nav-bar";
import "@m3e/web/tabs";
import "@m3e/web/shape";
import "@m3e/web/core/anchoring";
import "@m3e/web/heading";
import "@m3e/web/progress-indicator";
import "@m3e/web/loading-indicator";
import "@m3e/web/carousel";
import "@m3e/web/paginator";
import "@m3e/web/callout";
import "@m3e/web/checkbox";
import "@m3e/web/fab";

// Plugin base styles first; our M3E bridge remaps VitePress / blog-plugin CSS
// variables to the Material roles published by m3e-theme.
import "@binarynoir/vitepress-blog/style.css";
import "./styles/foundations.css";
import "./styles/theme.css";
import "./styles/links.css";
import "./styles/blog.css";

import Layout from "./Layout.vue";
import BlogBrowseAnimations from "./components/BlogBrowseAnimations.vue";
import BlogLoadingIndicator from "./components/BlogLoadingIndicator.vue";
import BlogPaginator from "./components/BlogPaginator.vue";
import Giscus from "./components/Giscus.vue";
import HomeCarousel from "./components/HomeCarousel.vue";
import LicenseCard from "./components/LicenseCard.vue";
import OneLiner from "./components/OneLiner.vue";
import PageLoadingIndicator from "./components/PageLoadingIndicator.vue";
import PostCard from "./components/PostCard.vue";
import ProfileCard from "./components/ProfileCard.vue";
import SiteFooter from "./components/SiteFooter.vue";
import SocialLinks from "./components/SocialLinks.vue";
import { ensureM3ETheme } from "./utils/ensureM3ETheme";
import { installM3ERouter } from "./utils/installM3ERouter";
import { installOutlineScrollLock } from "./utils/installOutlineScrollLock";
import { installLinkFavicons } from "./utils/installLinkFavicons";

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
const isCustomElement = (tag: string) =>
  tag.startsWith("m3e-") || isMathElement(tag);

export default {
  extends: DefaultTheme,
  Layout,
  setup() {
    // Client-side ?page=, ?category=, ?tag=, ?year= and ?month= filtering,
    // plus the feed subscribe dialog, for plugin-generated blog pages.
    useBlog();
  },
  enhanceApp({ app, router }) {
    ensureM3ETheme();
    if (typeof document !== "undefined") {
      installM3ERouter(router);
      installOutlineScrollLock();
      installLinkFavicons();
    }
    app.component("PostCard", PostCard);
    app.component("ProfileCard", ProfileCard);
    app.component("SocialLinks", SocialLinks);
    app.component("LicenseCard", LicenseCard);
    app.component("SiteFooter", SiteFooter);
    app.component("OneLiner", OneLiner);
    app.component("HomeCarousel", HomeCarousel);
    app.component("PageLoadingIndicator", PageLoadingIndicator);
    app.component("BlogPaginator", BlogPaginator);
    app.component("BlogBrowseAnimations", BlogBrowseAnimations);
    app.component("BlogLoadingIndicator", BlogLoadingIndicator);
    app.component("Giscus", Giscus);

    // Belt and braces for any MathJax or m3e element emitted at runtime.
    app.config.compilerOptions.isCustomElement = isCustomElement;
  },
} satisfies Theme;
