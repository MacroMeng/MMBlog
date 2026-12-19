<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

const visible = ref(false);
let frame: number | undefined;

function update() {
  frame = undefined;
  visible.value = window.scrollY > 320;
}

function scheduleUpdate() {
  if (frame === undefined) frame = window.requestAnimationFrame(update);
}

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

onMounted(() => {
  update();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
});

onBeforeUnmount(() => {
  if (frame !== undefined) window.cancelAnimationFrame(frame);
  window.removeEventListener("scroll", scheduleUpdate);
  window.removeEventListener("resize", scheduleUpdate);
});
</script>

<template>
  <div class="m3e-back-to-top" :class="{ 'm3e-back-to-top--visible': visible }">
    <m3e-fab
      class="m3e-back-to-top__fab"
      variant="primary"
      size="small"
      aria-label="回到顶部"
      title="回到顶部"
      @click="backToTop"
    >
      <m3e-icon name="arrow_upward"></m3e-icon>
    </m3e-fab>
  </div>
</template>

<style scoped>
.m3e-back-to-top {
  position: fixed;
  inset-inline-end: max(20px, calc((100vw - 1232px) / 2));
  inset-block-end: max(24px, env(safe-area-inset-bottom, 0px));
  z-index: 55;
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

@media (max-width: 767px) {
  .m3e-back-to-top {
    inset-inline-end: 16px;
    inset-block-end: calc(80px + env(safe-area-inset-bottom, 0px));
  }
}
</style>
