<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useData, withBase } from "vitepress";
import { useM3EConfig } from "../composables/useM3EConfig";

const config = useM3EConfig();
const { isDark } = useData();
const host = ref<HTMLElement | null>(null);

/**
 * Giscus only loads when both GitHub ids are present; a partial
 * configuration (or the empty default) renders nothing so the site never
 * emits a broken comment widget.
 */
const enabled = computed(() => {
  const giscus = config.value.giscus;
  return Boolean(
    giscus.repo && giscus.repoId && giscus.category && giscus.categoryId,
  );
});

// The site toggles VitePress' `isDark` class rather than the OS preference,
// so pick the generated fixed-palette file instead of relying on the
// `prefers-color-scheme` media query inside the giscus.app iframe.
const themePath = computed(() => {
  const path = withBase(config.value.giscus.themeUrl);
  return path.replace(/\.css$/, isDark.value ? "-dark.css" : "-light.css");
});

function sendTheme() {
  const iframe = host.value?.querySelector<HTMLIFrameElement>(
    "iframe.giscus-frame",
  );
  iframe?.contentWindow?.postMessage(
    {
      giscus: {
        setConfig: {
          theme: new URL(themePath.value, window.location.origin).href,
        },
      },
    },
    "https://giscus.app",
  );
}

watch(isDark, sendTheme);

function injectScript() {
  if (!enabled.value || !host.value) return;
  if (host.value.querySelector("script[data-m3e-giscus]")) return;

  const script = document.createElement("script");
  script.src = "https://giscus.app/client.js";
  script.async = true;
  script.crossOrigin = "anonymous";
  script.setAttribute("data-m3e-giscus", "");
  script.setAttribute("data-repo", config.value.giscus.repo);
  script.setAttribute("data-repo-id", config.value.giscus.repoId);
  script.setAttribute("data-category", config.value.giscus.category);
  script.setAttribute("data-category-id", config.value.giscus.categoryId);
  script.setAttribute("data-mapping", config.value.giscus.mapping);
  script.setAttribute("data-strict", "0");
  script.setAttribute("data-reactions-enabled", "1");
  script.setAttribute("data-emit-metadata", "0");
  script.setAttribute("data-input-position", "top");
  // Giscus reads the theme URL from `data-theme`. The theme CSS is applied
  // inside the cross-origin giscus.app iframe, so it must be an absolute URL
  // rather than a site-relative path. `data-theme-url` is kept alongside it as
  // the documented custom-theme attribute.
  const themeUrl = new URL(themePath.value, window.location.origin).href;
  script.setAttribute("data-theme-url", themeUrl);
  script.setAttribute("data-theme", themeUrl);
  host.value.appendChild(script);
}

onMounted(injectScript);

onBeforeUnmount(() => {
  if (host.value) host.value.innerHTML = "";
});
</script>

<template>
  <div
    v-if="enabled"
    ref="host"
    class="m3e-giscus"
    role="region"
    aria-label="评论"
  ></div>
</template>

<style scoped>
.m3e-giscus {
  margin-block-start: var(--md-sys-measurement-space300);
  margin-block-end: var(--md-sys-measurement-space100);
}
</style>
