<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useM3EConfig } from "../composables/useM3EConfig";
import type { M3EShapeName, SocialLinkConfig } from "../types/site-config";
import { randomShapeName } from "../utils/shapes";
import { resolveHref } from "../utils/url";

withDefaults(
  defineProps<{
    compact?: boolean;
    label?: string;
  }>(),
  { compact: false, label: "社交链接" },
);

const config = useM3EConfig();
const isExternal = (href: string) => /^https?:\/\//.test(href);
const randomShapes = ref<Array<M3EShapeName | undefined>>([]);

function compactShape(link: SocialLinkConfig, index: number): M3EShapeName {
  return link.shape ?? randomShapes.value[index] ?? "circle";
}

onMounted(() => {
  const used = new Set<M3EShapeName>();
  randomShapes.value = config.value.socials.map((link) => {
    if (link.shape) {
      used.add(link.shape);
      return link.shape;
    }
    const shape = randomShapeName(used);
    used.add(shape);
    return shape;
  });
});
</script>

<template>
  <nav
    v-if="config.socials.length"
    class="social-links"
    :class="{ 'is-compact': compact }"
    :aria-label="label"
  >
    <template v-for="(link, index) in config.socials" :key="link.label">
      <m3e-button
        v-if="!compact"
        class="social-link"
        variant="outlined"
        size="medium"
        :href="resolveHref(link.href)"
        :target="isExternal(link.href) ? '_blank' : undefined"
        :rel="isExternal(link.href) ? 'noreferrer noopener' : undefined"
      >
        <m3e-icon slot="icon" :name="link.icon"></m3e-icon>
        <span class="social-link__text">
          <span class="social-link__label">{{ link.label }}</span>
          <span v-if="link.handle" class="social-link__handle">{{
            link.handle
          }}</span>
        </span>
        <m3e-icon slot="trailing-icon" name="arrow_outward"></m3e-icon>
      </m3e-button>

      <a
        v-else
        class="social-link social-link--compact"
        :href="resolveHref(link.href)"
        :aria-label="link.label"
        :title="link.label"
        :target="isExternal(link.href) ? '_blank' : undefined"
        :rel="isExternal(link.href) ? 'noreferrer noopener' : undefined"
      >
        <m3e-shape
          class="social-link__shape"
          :name="compactShape(link, index)"
          aria-hidden="true"
        ></m3e-shape>
        <m3e-icon
          class="social-link__compact-icon"
          :name="link.icon"
          aria-hidden="true"
        ></m3e-icon>
      </a>
    </template>
  </nav>
</template>

<style scoped>
.social-links {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  min-inline-size: 0;
  gap: var(--md-sys-measurement-space100);
}

.social-link {
  --m3e-outlined-button-label-text-color: var(--md-sys-color-on-surface);
  --m3e-outlined-button-icon-color: var(--md-sys-color-on-surface-variant);
  --m3e-outlined-button-hover-state-layer-color: var(--md-sys-color-primary);
}

.social-link__text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0px;
  line-height: 1;
  text-align: start;
}

.social-link__label {
  font-size: var(--md-sys-typescale-label-large-font-size);
  font-weight: 600;
  letter-spacing: var(--md-sys-typescale-label-large-tracking);
}

.social-link__handle {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
  font-weight: 400;
  letter-spacing: var(--md-sys-typescale-body-small-tracking);
}

.is-compact {
  align-items: center;
  justify-content: flex-start;
  gap: var(--md-sys-measurement-space50);
}

.social-link--compact {
  --social-shape-color: var(--md-sys-color-secondary-container);
  --social-shape-icon-color: var(--md-sys-color-on-secondary-container);

  position: relative;
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  inline-size: 40px;
  block-size: 40px;
  min-inline-size: 40px;
  min-block-size: 40px;
  border-radius: var(--md-sys-shape-corner-small);
  color: var(--social-shape-icon-color);
  text-decoration: none;
  isolation: isolate;
  overflow: visible;
  transition:
    color var(--md-sys-motion-spring-fast-effects),
    transform var(--md-sys-motion-spring-fast-spatial);
}

.social-link--compact:hover {
  --social-shape-color: var(--md-sys-color-tertiary-container);
  --social-shape-icon-color: var(--md-sys-color-on-tertiary-container);

  color: var(--social-shape-icon-color);
  transform: translateY(-2px);
}

.social-link--compact:focus-visible {
  outline: 2px solid var(--md-sys-color-primary);
  outline-offset: 3px;
}

.social-link__shape {
  --m3e-shape-size: 100%;
  --m3e-shape-container-color: var(--social-shape-color);
  --m3e-shape-transition:
    clip-path var(--md-sys-motion-spring-slow-effects),
    background-color var(--md-sys-motion-spring-fast-effects);

  position: absolute;
  inset: 0;
  z-index: 0;
  inline-size: 100%;
  block-size: 100%;
  aspect-ratio: auto;
  pointer-events: none;
}

.social-link--compact .social-link__compact-icon {
  position: relative;
  z-index: 1;
  --m3e-icon-size: 20px;
  color: currentcolor;
  pointer-events: none;
}

@media (max-width: 560px) {
  .social-links:not(.is-compact) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .social-links:not(.is-compact) .social-link {
    inline-size: 100%;
  }
}

@media (max-width: 480px) {
  .social-links:not(.is-compact) {
    grid-template-columns: 1fr;
  }

  .social-links.is-compact {
    inline-size: 100%;
    flex-wrap: wrap;
  }
}

@media (max-width: 380px) {
  .social-links.is-compact {
    gap: var(--md-sys-measurement-space25);
  }
}

@media (prefers-reduced-motion: reduce) {
  .social-link--compact:hover {
    transform: none;
  }
}
</style>
