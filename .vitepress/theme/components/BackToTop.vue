<script setup lang="ts">
import { useReadingProgress } from "../composables/useReadingProgress";

const { progress, visible, scrolling } = useReadingProgress();

function backToTop() {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: reduceMotion ? "auto" : "smooth",
  });
}
</script>

<template>
  <div
    class="m3e-back-to-top"
    :class="{
      'm3e-back-to-top--visible': visible,
      'm3e-back-to-top--scrolling': scrolling,
    }"
  >
    <!-- Wavy circular reading-progress ring, rendered as the button outline. -->
    <m3e-circular-progress-indicator
      class="m3e-back-to-top__ring"
      variant="wavy"
      :value="progress"
      :max="100"
      aria-hidden="true"
    ></m3e-circular-progress-indicator>

    <m3e-icon-button
      class="m3e-back-to-top__button"
      variant="filled"
      size="small"
      shape="rounded"
      aria-label="回到顶部"
      title="回到顶部"
      @click="backToTop"
    >
      <m3e-icon name="arrow_upward" aria-hidden="true"></m3e-icon>
    </m3e-icon-button>
  </div>
</template>

<style scoped>
.m3e-back-to-top {
  position: fixed;
  inset-inline-end: max(20px, calc((100vw - 1232px) / 2));
  inset-block-end: max(24px, env(safe-area-inset-bottom, 0px));
  z-index: 55;
  block-size: 64px;
  inline-size: 64px;
  display: grid;
  place-items: center;
  opacity: 0;
  pointer-events: none;
  transform: translateY(12px) scale(0.92);
  transition:
    opacity var(--md-sys-motion-spring-fast-effects),
    transform var(--md-sys-motion-spring-fast-spatial);
}

.m3e-back-to-top--visible {
  opacity: 1;
  pointer-events: auto;
  transform: none;
}

/* The wavy ring is the outer decoration; it sits behind the button so the
   arrow icon stays readable and never gets covered. */
.m3e-back-to-top__ring {
  position: absolute;
  inset: 0;
  --m3e-circular-wavy-progress-indicator-diameter: 64px;
  --m3e-circular-progress-indicator-thickness: 4px;
  --m3e-progress-indicator-color: var(--md-sys-color-primary);
  --m3e-progress-indicator-track-color: var(
    --md-sys-color-surface-container-highest
  );
  /* Keep the ring flat while the page is at rest. The wavy shape only
     animates during an actual scroll, so the FAB does not wobble on its own. */
  --m3e-circular-wavy-progress-indicator-amplitude: 0px;
}

.m3e-back-to-top--scrolling .m3e-back-to-top__ring {
  --m3e-circular-wavy-progress-indicator-amplitude: 1.6px;
}

.m3e-back-to-top__button {
  position: relative;
  z-index: 1;
  /* Small (40px) sits inside the 64px ring with clearance on every side. */
  --m3e-icon-button-icon-size: 22px;
}

@media (max-width: 767px) {
  .m3e-back-to-top {
    inset-inline-end: 16px;
    inset-block-end: calc(80px + env(safe-area-inset-bottom, 0px));
  }
}
</style>
