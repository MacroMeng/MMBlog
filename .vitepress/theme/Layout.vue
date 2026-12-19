<script setup lang="ts">
import { computed } from "vue";
import { useData } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import VPNavBarSearch from "vitepress/dist/client/theme-default/components/VPNavBarSearch.vue";
import ExpressiveShapeField from "./components/ExpressiveShapeField.vue";
import BlogBrowseAnimations from "./components/BlogBrowseAnimations.vue";
import BlogLoadingIndicator from "./components/BlogLoadingIndicator.vue";
import BlogPaginator from "./components/BlogPaginator.vue";
import Giscus from "./components/Giscus.vue";
import LicenseCard from "./components/LicenseCard.vue";
import LinkPreview from "./components/LinkPreview.vue";
import M3ENavBar from "./components/M3ENavBar.vue";
import BackToTop from "./components/BackToTop.vue";
import PageLoadingIndicator from "./components/PageLoadingIndicator.vue";
import SiteFooter from "./components/SiteFooter.vue";
import ThemeSync from "./components/ThemeSync.vue";
import M3EHome from "./layouts/M3EHome.vue";

const { frontmatter } = useData();
const isM3EHome = computed(() => frontmatter.value.layout === "m3e-home");
const isAboutPage = computed(() =>
  String(frontmatter.value.pageClass ?? "")
    .split(/\s+/)
    .includes("about-page"),
);
const isBlogPost = computed(() => Boolean(frontmatter.value.blog));
</script>

<template>
  <div class="M3EHomeLayout m3e-site-root">
    <ThemeSync />
    <a v-if="isM3EHome" class="skip-link" href="#main">跳到正文</a>
    <M3ENavBar />

    <div v-if="isAboutPage" class="m3e-about-shapes">
      <ExpressiveShapeField variant="about" />
    </div>

    <!-- Home does not render DefaultTheme.Layout, so mount VitePress's local
         search provider here (visually hidden). It owns the translated dialog
         and keyboard shortcuts; M3ENavBar opens it through its native trigger. -->
    <div v-if="isM3EHome" class="m3e-search-source">
      <VPNavBarSearch />
    </div>

    <main v-if="isM3EHome" id="main" class="m3e-site-main" tabindex="-1">
      <M3EHome />
    </main>

    <DefaultTheme.Layout v-else>
      <!--
        `doc-footer-before` lives inside VPDocFooter, which VitePress renders
        only when editLink / lastUpdated / prev-next exist. The blog plugin
        replaces prev-next with its own post nav, so that footer (and its slot)
        disappears on posts. `doc-after` is unconditional and keeps the licence
        card at the bottom of every post.
      -->
      <template #doc-after>
        <LicenseCard />
        <Giscus v-if="isBlogPost" />
      </template>
      <template #layout-bottom>
        <SiteFooter />
      </template>
    </DefaultTheme.Layout>

    <LinkPreview />
    <BackToTop />
    <PageLoadingIndicator />
    <BlogPaginator />
    <BlogBrowseAnimations />
    <BlogLoadingIndicator />
  </div>
</template>

<style scoped>
.m3e-site-root {
  position: relative;
  display: flex;
  flex-direction: column;
  min-block-size: 100vh;
  overflow-x: clip;
  background: var(--md-sys-color-surface);
}

.m3e-about-shapes {
  position: absolute;
  inset-block: calc(var(--vp-nav-height, 64px) + 1px) 0;
  inset-inline: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.m3e-site-main {
  flex: 1;
}

/* The M3E app bar replaces the VitePress nav visually. VPNav stays mounted so
   VitePress's local-search index, Ctrl/Cmd+K and '/' shortcuts keep working. */
.m3e-site-root :deep(.VPNav) {
  display: none;
}

.m3e-search-source {
  display: none;
}

.m3e-site-root :deep(.Layout) {
  flex: 1;
  min-block-size: 0;
  position: relative;
  z-index: 1;
}

.m3e-site-root :deep(.VPContent) {
  padding-top: 0 !important;
}

.m3e-site-root :deep(.VPLocalNav) {
  top: var(--vp-nav-height) !important;
  z-index: 45;
}

.m3e-site-root :deep(.VPLocalNav.empty) {
  display: none;
}

.skip-link {
  position: fixed;
  inset-block-start: 8px;
  inset-inline-start: 8px;
  z-index: 100;
  padding: var(--md-sys-measurement-space125) var(--md-sys-measurement-space200);
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  font-weight: 600;
  text-decoration: none;
  transform: translateY(-160%);
  transition: transform var(--md-sys-motion-spring-fast-spatial);
}

.skip-link:focus {
  transform: translateY(0);
}

main:focus {
  outline: none;
}

@media (max-width: 767px) {
  .m3e-site-root {
    padding-block-end: calc(80px + env(safe-area-inset-bottom, 0px));
  }
}
</style>
