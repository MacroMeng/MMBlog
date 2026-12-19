<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vitepress";

const route = useRoute();
const progress = ref(0);
let target = 0;
let displayed = 0;
let frame: number | undefined;

function readTarget(): number {
  const root = document.documentElement;
  const max = Math.max(0, root.scrollHeight - window.innerHeight);
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) * 100 : 0;
}

function snapTo(value: number) {
  target = value;
  displayed = value;
  progress.value = Math.round(value * 10) / 10;
}

function tick() {
  const delta = target - displayed;
  if (Math.abs(delta) < 0.05) {
    snapTo(target);
    frame = undefined;
    return;
  }
  // Ease toward the scroll target so the header bar glides instead of
  // stepping with every scroll event.
  displayed += delta * 0.18;
  progress.value = Math.round(displayed * 10) / 10;
  frame = window.requestAnimationFrame(tick);
}

function scheduleMeasure() {
  target = readTarget();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    snapTo(target);
    return;
  }
  if (frame === undefined) frame = window.requestAnimationFrame(tick);
}

onMounted(() => {
  snapTo(readTarget());
  window.addEventListener("scroll", scheduleMeasure, { passive: true });
  window.addEventListener("resize", scheduleMeasure);
});

onBeforeUnmount(() => {
  if (frame !== undefined) window.cancelAnimationFrame(frame);
  window.removeEventListener("scroll", scheduleMeasure);
  window.removeEventListener("resize", scheduleMeasure);
});

watch(
  () => route.path,
  async () => {
    await nextTick();
    scheduleMeasure();
  },
);
</script>

<template>
  <m3e-linear-progress-indicator
    class="m3e-reading-progress"
    variant="flat"
    :value="progress"
    :max="100"
    aria-label="页面阅读进度"
  ></m3e-linear-progress-indicator>
</template>

<style scoped>
.m3e-reading-progress {
  position: absolute;
  inset-inline: 0;
  inset-block-end: -1px;
  z-index: 1;
  display: block;
  inline-size: 100%;
  block-size: 4px;
  pointer-events: none;
  --m3e-linear-progress-indicator-thickness: 4px;
  --m3e-linear-progress-indicator-shape: 0;
  --m3e-progress-indicator-color: var(--md-sys-color-primary);
  --m3e-progress-indicator-track-color: var(
    --md-sys-color-surface-container-highest
  );
}
</style>
