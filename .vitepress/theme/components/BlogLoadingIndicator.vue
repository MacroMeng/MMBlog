<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vitepress";

/**
 * Shows an M3E loading indicator while an internal navigation is in flight,
 * including blog page switches. Only the blog routes are tracked so the
 * indicator never flickers for instant in-page anchor or quick nav.
 */

const router = useRouter();
const route = useRoute();
const loading = ref(false);
let hideTimer: ReturnType<typeof setTimeout> | undefined;

function isBlogPath(path: string) {
  return path.startsWith("/blog");
}

function show() {
  if (loading.value) return;
  loading.value = true;
  if (hideTimer) window.clearTimeout(hideTimer);
  hideTimer = undefined;
}

function hide() {
  if (hideTimer) window.clearTimeout(hideTimer);
  // Keep it visible briefly so very fast transitions don't flash.
  hideTimer = window.setTimeout(() => {
    loading.value = false;
    hideTimer = undefined;
  }, 220);
}

onMounted(() => {
  if (typeof window === "undefined") return;

  router.onBeforeRouteChange = (to: string) => {
    if (!isBlogPath(to) && !isBlogPath(route.path)) return;
    show();
  };
  router.onAfterPageLoad = () => hide();
  router.onAfterRouteChange = () => hide();

  onBeforeUnmount(() => {
    if (hideTimer) window.clearTimeout(hideTimer);
    router.onBeforeRouteChange = undefined;
    router.onAfterPageLoad = undefined;
    router.onAfterRouteChange = undefined;
  });
});
</script>

<template>
  <Transition name="m3e-page-loading">
    <div
      v-if="loading"
      class="m3e-page-loading"
      role="status"
      aria-live="polite"
    >
      <m3e-loading-indicator
        variant="contained"
        aria-label="正在加载页面"
      ></m3e-loading-indicator>
      <span class="m3e-page-loading__text">正在加载…</span>
    </div>
  </Transition>
</template>

<style scoped>
.m3e-page-loading {
  position: fixed;
  inset-block-start: calc(var(--vp-nav-height, 64px) + 12px);
  inset-inline: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--md-sys-measurement-space100);
  pointer-events: none;
}

.m3e-page-loading__text {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-large-font-size);
  font-weight: var(--md-sys-typescale-emphasized-label-large-font-weight);
  letter-spacing: var(--md-sys-typescale-label-large-tracking);
}

.m3e-page-loading-enter-active,
.m3e-page-loading-leave-active {
  transition:
    opacity var(--md-sys-motion-spring-fast-effects),
    transform var(--md-sys-motion-spring-fast-spatial);
}

.m3e-page-loading-enter-from,
.m3e-page-loading-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .m3e-page-loading-enter-active,
  .m3e-page-loading-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
