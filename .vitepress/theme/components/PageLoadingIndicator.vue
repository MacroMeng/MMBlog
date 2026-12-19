<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vitepress";
// Registers the M3E loading indicator used for route transitions.
import "@m3e/web/loading-indicator";

const SHOW_DELAY = 120;
const MIN_VISIBLE = 320;

const visible = ref(false);

let showTimer: ReturnType<typeof setTimeout> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
let startedAt = 0;

const router = useRouter();

let restoreHooks: (() => void) | undefined;

function clearTimers() {
  if (showTimer !== undefined) window.clearTimeout(showTimer);
  if (hideTimer !== undefined) window.clearTimeout(hideTimer);
  showTimer = undefined;
  hideTimer = undefined;
}

/**
 * Delay the appearance slightly so instant client-side transitions never
 * flash the indicator: if the route settles before the delay elapses, `hide`
 * clears the timer and the indicator is never shown.
 */
function show() {
  clearTimers();
  startedAt = Date.now();
  showTimer = window.setTimeout(() => {
    showTimer = undefined;
    visible.value = true;
  }, SHOW_DELAY);
}

/** Keep the indicator up for a short minimum so fast transitions do not flicker. */
function hide() {
  clearTimers();
  if (!visible.value) return;
  const elapsed = Date.now() - startedAt;
  const remaining = Math.max(0, MIN_VISIBLE - elapsed);
  hideTimer = window.setTimeout(() => {
    hideTimer = undefined;
    visible.value = false;
  }, remaining);
}

onMounted(() => {
  const previousBeforeRouteChange = router.onBeforeRouteChange;
  const previousAfterPageLoad = router.onAfterPageLoad;
  const previousAfterRouteChange = router.onAfterRouteChange;

  router.onBeforeRouteChange = (to) => {
    show();
    return previousBeforeRouteChange?.(to);
  };
  router.onAfterPageLoad = (to) => {
    hide();
    return previousAfterPageLoad?.(to);
  };
  router.onAfterRouteChange = (to) => {
    hide();
    return previousAfterRouteChange?.(to);
  };

  restoreHooks = () => {
    clearTimers();
    router.onBeforeRouteChange = previousBeforeRouteChange;
    router.onAfterPageLoad = previousAfterPageLoad;
    router.onAfterRouteChange = previousAfterRouteChange;
  };
});

onBeforeUnmount(() => {
  restoreHooks?.();
});
</script>

<template>
  <div
    class="m3e-page-loading"
    :class="{ 'm3e-page-loading--visible': visible }"
    :aria-hidden="visible ? 'false' : 'true'"
  >
    <m3e-loading-indicator
      class="m3e-page-loading__indicator"
      variant="contained"
      synchronized
      aria-label="页面加载中"
    ></m3e-loading-indicator>
  </div>
</template>

<style scoped>
.m3e-page-loading {
  position: fixed;
  inset-block-start: calc(
    var(--vp-nav-height, 64px) + var(--md-sys-measurement-space100)
  );
  inset-inline: 0;
  z-index: 75;
  display: flex;
  justify-content: center;
  pointer-events: none;
  opacity: 0;
  transform: translateY(-6px) scale(0.94);
  transition:
    opacity var(--md-sys-motion-spring-fast-effects),
    transform var(--md-sys-motion-spring-fast-spatial);
}

.m3e-page-loading--visible {
  opacity: 1;
  transform: none;
}

.m3e-page-loading__indicator {
  --m3e-loading-indicator-container-size: 34px;
}

@media (prefers-reduced-motion: reduce) {
  .m3e-page-loading {
    transition: none;
    transform: none;
  }
}
</style>
