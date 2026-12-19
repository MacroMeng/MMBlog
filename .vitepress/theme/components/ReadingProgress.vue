<script setup lang="ts">
import { useReadingProgress } from "../composables/useReadingProgress";

const { progress } = useReadingProgress();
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
