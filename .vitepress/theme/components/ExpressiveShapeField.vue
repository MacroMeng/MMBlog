<script setup lang="ts">
import { computed } from "vue";
import type { CSSProperties } from "vue";
import type { ShapeName } from "@m3e/web/shape";

interface ShapeSpec {
  name: ShapeName;
  optional?: boolean;
  style: CSSProperties;
}

const props = withDefaults(
  defineProps<{
    variant?: "hero" | "about";
  }>(),
  { variant: "hero" },
);

function vars(values: Record<string, string>) {
  return values as CSSProperties;
}

const heroShapes: ShapeSpec[] = [
  {
    name: "flower",
    style: vars({
      "--shape-x": "2%",
      "--shape-size": "clamp(72px, 8vw, 124px)",
      "--shape-duration": "46s",
      "--shape-delay": "-17s",
      "--shape-drift": "36px",
      "--shape-turn": "320deg",
      "--shape-start-rotation": "-18deg",
      "--shape-opacity": "0.38",
      "--shape-top": "18%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-primary-container) 70%, transparent)",
    }),
  },
  {
    name: "sunny",
    style: vars({
      "--shape-x": "84%",
      "--shape-size": "clamp(88px, 11vw, 168px)",
      "--shape-duration": "58s",
      "--shape-delay": "-39s",
      "--shape-drift": "-42px",
      "--shape-turn": "-300deg",
      "--shape-start-rotation": "14deg",
      "--shape-opacity": "0.34",
      "--shape-top": "56%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-tertiary-container) 68%, transparent)",
    }),
  },
  {
    name: "arch",
    style: vars({
      "--shape-x": "67%",
      "--shape-size": "clamp(60px, 7vw, 104px)",
      "--shape-duration": "42s",
      "--shape-delay": "-22s",
      "--shape-drift": "26px",
      "--shape-turn": "240deg",
      "--shape-start-rotation": "-10deg",
      "--shape-opacity": "0.3",
      "--shape-top": "24%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-secondary-container) 72%, transparent)",
    }),
  },
  {
    name: "soft-burst",
    optional: true,
    style: vars({
      "--shape-x": "34%",
      "--shape-size": "clamp(48px, 5vw, 76px)",
      "--shape-duration": "38s",
      "--shape-delay": "-28s",
      "--shape-drift": "-28px",
      "--shape-turn": "-220deg",
      "--shape-start-rotation": "8deg",
      "--shape-opacity": "0.28",
      "--shape-top": "40%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-primary-container) 60%, transparent)",
    }),
  },
  {
    name: "puffy",
    optional: true,
    style: vars({
      "--shape-x": "56%",
      "--shape-size": "clamp(38px, 4vw, 58px)",
      "--shape-duration": "34s",
      "--shape-delay": "-24s",
      "--shape-drift": "18px",
      "--shape-turn": "260deg",
      "--shape-start-rotation": "-24deg",
      "--shape-opacity": "0.26",
      "--shape-top": "72%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-tertiary-container) 55%, transparent)",
    }),
  },
];

const aboutShapes: ShapeSpec[] = [
  {
    name: "arch",
    style: vars({
      "--shape-x": "-4%",
      "--shape-size": "clamp(170px, 24vw, 320px)",
      "--shape-duration": "80s",
      "--shape-delay": "-20s",
      "--shape-drift": "52px",
      "--shape-turn": "220deg",
      "--shape-start-rotation": "-12deg",
      "--shape-opacity": "0.26",
      "--shape-top": "8%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-primary-container) 66%, transparent)",
    }),
  },
  {
    name: "puffy",
    style: vars({
      "--shape-x": "83%",
      "--shape-size": "clamp(130px, 18vw, 240px)",
      "--shape-duration": "68s",
      "--shape-delay": "-32s",
      "--shape-drift": "-36px",
      "--shape-turn": "-240deg",
      "--shape-start-rotation": "16deg",
      "--shape-opacity": "0.24",
      "--shape-top": "30%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-tertiary-container) 60%, transparent)",
    }),
  },
  {
    name: "flower",
    style: vars({
      "--shape-x": "64%",
      "--shape-size": "clamp(90px, 13vw, 172px)",
      "--shape-duration": "56s",
      "--shape-delay": "-44s",
      "--shape-drift": "-24px",
      "--shape-turn": "260deg",
      "--shape-start-rotation": "-20deg",
      "--shape-opacity": "0.2",
      "--shape-top": "55%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-secondary-container) 66%, transparent)",
    }),
  },
  {
    name: "sunny",
    style: vars({
      "--shape-x": "8%",
      "--shape-size": "clamp(110px, 15vw, 210px)",
      "--shape-duration": "74s",
      "--shape-delay": "-58s",
      "--shape-drift": "34px",
      "--shape-turn": "180deg",
      "--shape-start-rotation": "10deg",
      "--shape-opacity": "0.18",
      "--shape-top": "68%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-primary-container) 58%, transparent)",
    }),
  },
  {
    name: "soft-burst",
    style: vars({
      "--shape-x": "78%",
      "--shape-size": "clamp(70px, 9vw, 120px)",
      "--shape-duration": "50s",
      "--shape-delay": "-14s",
      "--shape-drift": "22px",
      "--shape-turn": "300deg",
      "--shape-start-rotation": "-8deg",
      "--shape-opacity": "0.2",
      "--shape-top": "84%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-tertiary-container) 55%, transparent)",
    }),
  },
  {
    name: "gem",
    optional: true,
    style: vars({
      "--shape-x": "28%",
      "--shape-size": "clamp(54px, 7vw, 88px)",
      "--shape-duration": "44s",
      "--shape-delay": "-31s",
      "--shape-drift": "-18px",
      "--shape-turn": "-260deg",
      "--shape-start-rotation": "20deg",
      "--shape-opacity": "0.18",
      "--shape-top": "44%",
      "--shape-color":
        "color-mix(in srgb, var(--md-sys-color-secondary-container) 55%, transparent)",
    }),
  },
];

const shapes = computed(() =>
  props.variant === "about" ? aboutShapes : heroShapes,
);
</script>

<template>
  <div class="expressive-shapes" aria-hidden="true">
    <m3e-shape
      v-for="(shape, index) in shapes"
      :key="`${shape.name}-${index}`"
      class="expressive-shape"
      :class="{ 'expressive-shape--optional': shape.optional }"
      :name="shape.name"
      :style="shape.style"
    ></m3e-shape>
  </div>
</template>

<style scoped>
.expressive-shapes {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  container-type: size;
  pointer-events: none;
}

.expressive-shape {
  --m3e-shape-size: var(--shape-size);
  --m3e-shape-container-color: var(--shape-color);
  --m3e-shape-transition: none;

  position: absolute;
  inset-block-start: 0;
  inset-inline-start: var(--shape-x);
  inline-size: var(--shape-size);
  block-size: var(--shape-size);
  aspect-ratio: 1;
  opacity: var(--shape-opacity);
  will-change: transform;
  animation: expressive-shape-drift var(--shape-duration) linear
    var(--shape-delay) infinite;
}

@keyframes expressive-shape-drift {
  from {
    transform: translate3d(0, -150%, 0) rotate(var(--shape-start-rotation));
  }

  to {
    transform: translate3d(var(--shape-drift), calc(100cqh + 150%), 0)
      rotate(calc(var(--shape-start-rotation) + var(--shape-turn)));
  }
}

@media (max-width: 640px) {
  .expressive-shape--optional {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .expressive-shape {
    inset-block-start: var(--shape-top);
    animation: none !important;
    transform: rotate(var(--shape-start-rotation));
    will-change: auto;
  }
}
</style>
