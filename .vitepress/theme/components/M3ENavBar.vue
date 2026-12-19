<script setup lang="ts">
import { computed } from "vue";
import { useData, useRoute, useRouter, withBase } from "vitepress";
import { resolveHref } from "../utils/url";
import ReadingProgress from "./ReadingProgress.vue";

interface NavItem {
  text: string;
  link: string;
}

const { theme, site, isDark } = useData();
const route = useRoute();
const router = useRouter();

const brandName = computed(
  () => (theme.value.siteTitle as string | undefined) || site.value.title,
);
const brandLogo = computed(() => {
  const logo = theme.value.logo;
  if (typeof logo === "string") return withBase(logo);
  if (logo && typeof logo === "object") {
    return withBase(logo.light ?? logo.dark ?? "");
  }
  return "";
});
const navItems = computed<NavItem[]>(() =>
  (theme.value.nav ?? []).flatMap((item) =>
    "link" in item && typeof item.link === "string"
      ? [{ text: item.text, link: item.link }]
      : [],
  ),
);

function normalizedPath() {
  return route.path.replace(/\/index\.html$/, "/");
}

function isActive(link: string) {
  const current = normalizedPath();
  if (link === "/") return current === "/";
  const basePath = link.replace(/\/$/, "");
  return current === basePath || current.startsWith(`${basePath}/`);
}

const navIcons: Record<string, string> = {
  "/": "home",
  "/blog/": "article",
  "/about": "person",
};

function iconFor(link: string) {
  return navIcons[link] ?? "arrow_forward";
}

interface TabsElement extends HTMLElement {
  selectedIndex: number;
}

function onTabsChange(event: Event) {
  const tabs = event.currentTarget as TabsElement | null;
  const item = tabs ? navItems.value[tabs.selectedIndex] : undefined;
  if (!item || isActive(item.link)) return;
  void router.go(resolveHref(item.link));
}

function openSearch() {
  // VitePress's local index, keyboard shortcuts and translated dialog stay in
  // charge. Its hidden native trigger opens the teleported search dialog.
  const trigger = document.querySelector<HTMLButtonElement>(
    ".VPNavBarSearchButton",
  );
  trigger?.click();
}

function toggleAppearance() {
  isDark.value = !isDark.value;
}
</script>

<template>
  <header class="m3e-site-header">
    <m3e-app-bar class="m3e-topbar">
      <a
        slot="leading"
        class="m3e-topbar__brand"
        :href="resolveHref('/')"
        :aria-label="`${brandName}，返回首页`"
      >
        <span class="m3e-topbar__brand-label">
          <m3e-avatar v-if="brandLogo" class="m3e-topbar__avatar">
            <img :src="brandLogo" alt="" width="32" height="32" />
          </m3e-avatar>
          <span>{{ brandName }}</span>
        </span>
      </a>

      <div slot="trailing" class="m3e-topbar__actions">
        <m3e-tabs
          class="m3e-topbar__links"
          aria-label="主导航"
          variant="primary"
          disable-pagination
          disable-swipe
          @change="onTabsChange"
        >
          <m3e-tab
            v-for="item in navItems"
            :key="item.link"
            :selected="isActive(item.link)"
            :data-nav-link="item.link"
          >
            {{ item.text }}
          </m3e-tab>
        </m3e-tabs>

        <m3e-button
          class="site-search__trigger site-search__trigger--desktop"
          variant="outlined"
          size="small"
          aria-label="搜索文章"
          aria-keyshortcuts="/ control+k meta+k"
          @click="openSearch"
        >
          <m3e-icon slot="icon" name="search"></m3e-icon>
          搜索
          <kbd class="site-search__kbd">Ctrl K</kbd>
        </m3e-button>

        <m3e-icon-button
          class="site-search__trigger site-search__trigger--mobile"
          variant="standard"
          aria-label="搜索文章"
          aria-keyshortcuts="/ control+k meta+k"
          @click="openSearch"
        >
          <m3e-icon name="search"></m3e-icon>
        </m3e-icon-button>

        <m3e-icon-button
          variant="standard"
          :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'"
          :title="isDark ? '切换到浅色模式' : '切换到深色模式'"
          @click="toggleAppearance"
        >
          <m3e-icon :name="isDark ? 'light_mode' : 'dark_mode'"></m3e-icon>
        </m3e-icon-button>
      </div>
    </m3e-app-bar>

    <ReadingProgress />

    <m3e-nav-bar class="m3e-bottom-nav" aria-label="主导航">
      <m3e-nav-item
        v-for="item in navItems"
        :key="`bottom-${item.link}`"
        :href="resolveHref(item.link)"
        :selected="isActive(item.link)"
        :aria-current="isActive(item.link) ? 'page' : undefined"
      >
        <m3e-icon
          slot="icon"
          :name="iconFor(item.link)"
          :filled="isActive(item.link)"
        ></m3e-icon>
        {{ item.text }}
      </m3e-nav-item>
    </m3e-nav-bar>
  </header>
</template>

<style scoped>
.m3e-site-header {
  position: sticky;
  inset-block-start: 0;
  z-index: 60;
}

.m3e-topbar {
  --m3e-app-bar-container-color: color-mix(
    in srgb,
    var(--md-sys-color-surface) 88%,
    transparent
  );
  --m3e-app-bar-container-elevation: 0;
  --m3e-app-bar-container-elevation-on-scroll: 0;
  --m3e-app-bar-small-container-height: 64px;
  --m3e-app-bar-padding-left: max(20px, calc((100vw - 1232px) / 2));
  --m3e-app-bar-padding-right: max(20px, calc((100vw - 1232px) / 2));

  position: relative;
  border-block-end: 1px solid var(--md-sys-color-outline-variant);
  backdrop-filter: blur(18px) saturate(150%);
}

.m3e-topbar__brand {
  display: inline-flex;
  align-items: center;
  min-block-size: 40px;
  padding: var(--md-sys-measurement-space100) var(--md-sys-measurement-space150);
  border-radius: var(--md-sys-shape-corner-full);
  color: var(--md-sys-color-on-surface);
  text-decoration: none;
  transition:
    background-color var(--md-sys-motion-spring-fast-effects),
    color var(--md-sys-motion-spring-fast-effects);
}

.m3e-topbar__brand:hover {
  background: color-mix(in srgb, var(--md-sys-color-primary) 8%, transparent);
  color: var(--md-sys-color-primary);
}

.m3e-topbar__brand:focus-visible {
  outline: 2px solid var(--md-sys-color-primary);
  outline-offset: 2px;
}

.m3e-topbar__brand-label {
  display: inline-flex;
  align-items: center;
  gap: var(--md-sys-measurement-space100);
  font-weight: 620;
  letter-spacing: -0.01em;
}

.m3e-topbar__avatar {
  --m3e-avatar-size: 32px;
  --m3e-avatar-shape: var(--md-sys-shape-corner-small);
}

.m3e-topbar__avatar img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}

.m3e-topbar__actions {
  display: flex;
  align-items: center;
  gap: var(--md-sys-measurement-space50);
}

.m3e-topbar__links {
  /* m3e-tabs draws its inactive track as slide-group's bottom border, using
     --m3e-divider-thickness inside its shadow DOM. The app bar already owns
     the single header divider, so make that extra track invisible while
     keeping the active tab indicator. */
  --m3e-divider-thickness: 0px;
  --m3e-tabs-active-indicator-color: var(--md-sys-color-primary);
  --m3e-tab-selected-color: var(--md-sys-color-primary);
  --m3e-tab-unselected-color: var(--md-sys-color-on-surface-variant);
  --m3e-tab-font-size: var(--md-sys-typescale-label-large-font-size);
  --m3e-tab-font-weight: 600;
  --m3e-tab-line-height: var(--md-sys-typescale-label-large-line-height);
  --m3e-tab-padding-start: var(--md-sys-measurement-space200);
  --m3e-tab-padding-end: var(--md-sys-measurement-space200);

  flex: none;
  align-self: center;
}

.site-search__trigger--desktop {
  margin-inline-start: var(--md-sys-measurement-space100);
}

.site-search__trigger--mobile {
  display: none;
}

.site-search__kbd {
  margin-inline-start: var(--md-sys-measurement-space75);
  padding: 2px var(--md-sys-measurement-space75);
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-extra-small);
  color: var(--md-sys-color-on-surface-variant);
  font-family: var(--vp-font-family-base);
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
}

.m3e-bottom-nav {
  display: none;
}

@media (max-width: 767px) {
  .m3e-topbar {
    --m3e-app-bar-padding-left: var(--md-sys-measurement-space150);
    --m3e-app-bar-padding-right: var(--md-sys-measurement-space150);
  }

  .m3e-topbar__links,
  .site-search__trigger--desktop {
    display: none;
  }

  .site-search__trigger--mobile {
    display: inline-flex;
  }

  .m3e-bottom-nav {
    --m3e-nav-bar-container-color: var(--md-sys-color-surface-container);
    --m3e-nav-bar-height: 64px;

    position: fixed;
    inset-inline: 0;
    inset-block-end: 0;
    z-index: 65;
    display: flex;
    padding-block-end: env(safe-area-inset-bottom, 0);
    border-block-start: 1px solid var(--md-sys-color-outline-variant);
  }
}
</style>
