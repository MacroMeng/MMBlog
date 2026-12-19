<script setup lang="ts">
import { watchEffect } from "vue";
import { useData } from "vitepress";

const { isDark } = useData();

/**
 * m3e-theme owns the Material palette; VitePress owns the persisted appearance
 * preference. Keep the provider's scheme in sync with VitePress's isDark state.
 */
watchEffect(() => {
  if (typeof document === "undefined") return;
  const provider = document.getElementById("app-theme") as
    | (HTMLElement & { scheme?: string })
    | null;
  if (!provider) return;
  const scheme = isDark.value ? "dark" : "light";
  provider.scheme = scheme;
  provider.setAttribute("scheme", scheme);
});
</script>

<template>
  <span hidden aria-hidden="true" />
</template>
