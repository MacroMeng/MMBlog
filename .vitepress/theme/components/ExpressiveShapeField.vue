<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import type { CSSProperties } from "vue";
import type { ShapeName } from "@m3e/web/shape";
import { M3E_SHAPE_NAMES } from "../utils/shapes";

type ColorRole = "primary" | "secondary" | "tertiary";

interface ShapeSpec {
  name: ShapeName;
  optional?: boolean;
  style: CSSProperties;
}

interface ShapeTemplate {
  name: ShapeName;
  optional?: boolean;
  x: number;
  sizeMin: number;
  sizeVw: number;
  sizeMax: number;
  duration: number;
  delay: number;
  drift: number;
  turn: number;
  rotation: number;
  opacity: number;
  top: number;
  colorRole: ColorRole;
  colorAlpha: number;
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

function sizeValue(template: ShapeTemplate) {
  return `clamp(${template.sizeMin}px, ${template.sizeVw}vw, ${template.sizeMax}px)`;
}

function colorValue(template: ShapeTemplate) {
  return `color-mix(in srgb, var(--md-sys-color-${template.colorRole}-container) ${template.colorAlpha}%, transparent)`;
}

function specFrom(template: ShapeTemplate): ShapeSpec {
  return {
    name: template.name,
    optional: template.optional,
    style: vars({
      "--shape-x": `${template.x}%`,
      "--shape-size": sizeValue(template),
      "--shape-duration": `${template.duration}s`,
      "--shape-delay": `-${template.delay}s`,
      "--shape-drift": `${template.drift}px`,
      "--shape-turn": `${template.turn}deg`,
      "--shape-start-rotation": `${template.rotation}deg`,
      "--shape-opacity": `${template.opacity}`,
      "--shape-top": `${template.top}%`,
      "--shape-color": colorValue(template),
    }),
  };
}

/** Jitter a base value by a fraction, clamped to [min, max]. */
function jitter(base: number, fraction: number, min: number, max: number) {
  const span = base * fraction;
  const value = base + (Math.random() * 2 - 1) * span;
  return Math.min(max, Math.max(min, value));
}

const COLOR_ROLES: ColorRole[] = ["primary", "secondary", "tertiary"];

function randomSpec(template: ShapeTemplate): ShapeSpec {
  const role =
    COLOR_ROLES[Math.floor(Math.random() * COLOR_ROLES.length)] ?? "primary";
  const randomTemplate: ShapeTemplate = {
    ...template,
    name:
      M3E_SHAPE_NAMES[Math.floor(Math.random() * M3E_SHAPE_NAMES.length)] ??
      template.name,
    x: jitter(template.x, 0.5, -10, 105),
    sizeMin: jitter(template.sizeMin, 0.45, 28, 360),
    sizeVw: jitter(template.sizeVw, 0.45, 3, 30),
    sizeMax: Math.max(
      jitter(template.sizeMax, 0.45, 48, 420),
      jitter(template.sizeMin, 0.45, 28, 360) * 1.25,
    ),
    duration: jitter(template.duration, 0.45, 26, 110),
    delay: jitter(template.delay, 0.5, 4, 70),
    drift: jitter(template.drift, 0.8, -90, 90),
    turn: jitter(template.turn, 0.8, -360, 360),
    rotation: jitter(template.rotation, 0.8, -45, 45),
    opacity: jitter(template.opacity, 0.5, 0.12, 0.5),
    top: jitter(template.top, 0.45, -5, 100),
    colorAlpha: jitter(template.colorAlpha, 0.25, 45, 82),
    colorRole: role,
  };
  return specFrom(randomTemplate);
}

const heroTemplates: ShapeTemplate[] = [
  {
    name: "flower",
    x: 2,
    sizeMin: 72,
    sizeVw: 8,
    sizeMax: 124,
    duration: 46,
    delay: 17,
    drift: 36,
    turn: 320,
    rotation: -18,
    opacity: 0.38,
    top: 18,
    colorRole: "primary",
    colorAlpha: 70,
  },
  {
    name: "sunny",
    x: 84,
    sizeMin: 88,
    sizeVw: 11,
    sizeMax: 168,
    duration: 58,
    delay: 39,
    drift: -42,
    turn: -300,
    rotation: 14,
    opacity: 0.34,
    top: 56,
    colorRole: "tertiary",
    colorAlpha: 68,
  },
  {
    name: "arch",
    x: 67,
    sizeMin: 60,
    sizeVw: 7,
    sizeMax: 104,
    duration: 42,
    delay: 22,
    drift: 26,
    turn: 240,
    rotation: -10,
    opacity: 0.3,
    top: 24,
    colorRole: "secondary",
    colorAlpha: 72,
  },
  {
    name: "soft-burst",
    optional: true,
    x: 34,
    sizeMin: 48,
    sizeVw: 5,
    sizeMax: 76,
    duration: 38,
    delay: 28,
    drift: -28,
    turn: -220,
    rotation: 8,
    opacity: 0.28,
    top: 40,
    colorRole: "primary",
    colorAlpha: 60,
  },
  {
    name: "puffy",
    optional: true,
    x: 56,
    sizeMin: 38,
    sizeVw: 4,
    sizeMax: 58,
    duration: 34,
    delay: 24,
    drift: 18,
    turn: 260,
    rotation: -24,
    opacity: 0.26,
    top: 72,
    colorRole: "tertiary",
    colorAlpha: 55,
  },
];

const aboutTemplates: ShapeTemplate[] = [
  {
    name: "arch",
    x: -4,
    sizeMin: 170,
    sizeVw: 24,
    sizeMax: 320,
    duration: 80,
    delay: 20,
    drift: 52,
    turn: 220,
    rotation: -12,
    opacity: 0.26,
    top: 8,
    colorRole: "primary",
    colorAlpha: 66,
  },
  {
    name: "puffy",
    x: 83,
    sizeMin: 130,
    sizeVw: 18,
    sizeMax: 240,
    duration: 68,
    delay: 32,
    drift: -36,
    turn: -240,
    rotation: 16,
    opacity: 0.24,
    top: 30,
    colorRole: "tertiary",
    colorAlpha: 60,
  },
  {
    name: "flower",
    x: 64,
    sizeMin: 90,
    sizeVw: 13,
    sizeMax: 172,
    duration: 56,
    delay: 44,
    drift: -24,
    turn: 260,
    rotation: -20,
    opacity: 0.2,
    top: 55,
    colorRole: "secondary",
    colorAlpha: 66,
  },
  {
    name: "sunny",
    x: 8,
    sizeMin: 110,
    sizeVw: 15,
    sizeMax: 210,
    duration: 74,
    delay: 58,
    drift: 34,
    turn: 180,
    rotation: 10,
    opacity: 0.18,
    top: 68,
    colorRole: "primary",
    colorAlpha: 58,
  },
  {
    name: "soft-burst",
    x: 78,
    sizeMin: 70,
    sizeVw: 9,
    sizeMax: 120,
    duration: 50,
    delay: 14,
    drift: 22,
    turn: 300,
    rotation: -8,
    opacity: 0.2,
    top: 84,
    colorRole: "tertiary",
    colorAlpha: 55,
  },
  {
    name: "gem",
    optional: true,
    x: 28,
    sizeMin: 54,
    sizeVw: 7,
    sizeMax: 88,
    duration: 44,
    delay: 31,
    drift: -18,
    turn: -260,
    rotation: 20,
    opacity: 0.18,
    top: 44,
    colorRole: "secondary",
    colorAlpha: 55,
  },
];

function templatesFor(variant: "hero" | "about") {
  return variant === "about" ? aboutTemplates : heroTemplates;
}

/**
 * Deterministic spec list used for SSR and the first client render so the
 * prerendered markup and the hydrated DOM match. The layout is randomised in
 * `onMounted`, once hydration has settled.
 */
const shapes = ref<ShapeSpec[]>(templatesFor(props.variant).map(specFrom));

function rebuild(randomize: boolean) {
  shapes.value = templatesFor(props.variant).map((template) =>
    randomize ? randomSpec(template) : specFrom(template),
  );
}

onMounted(() => rebuild(true));

watch(
  () => props.variant,
  () => rebuild(true),
);

const shapeList = computed(() => shapes.value);
</script>

<template>
  <div class="expressive-shapes" aria-hidden="true">
    <m3e-shape
      v-for="(shape, index) in shapeList"
      :key="index"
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
  --m3e-shape-transition:
    opacity var(--md-sys-motion-spring-fast-effects),
    background-color var(--md-sys-motion-spring-fast-effects);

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
