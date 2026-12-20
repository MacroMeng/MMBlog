<script setup lang="ts">
import { computed } from "vue";
import { useM3EConfig } from "../composables/useM3EConfig";
import type { HomePost } from "../types/post";
import { formatPostDate } from "../utils/date";
import { resolveAsset, resolveHref } from "../utils/url";

const props = withDefaults(
  defineProps<{
    post: HomePost;
    featured?: boolean;
  }>(),
  { featured: false },
);

const config = useM3EConfig();

function resolveAuthor(name: string) {
  const author = config.value.authors[name];
  if (!author) return name;
  return typeof author === "string" ? author : author.name;
}

const authorLine = computed(() =>
  props.post.author.map((author) => resolveAuthor(author.name)).join("、"),
);
const dateLine = computed(() => formatPostDate(props.post.date));
</script>

<template>
  <div class="post-card-wrap" :class="{ 'is-featured': featured }">
    <m3e-card
      class="post-card"
      :class="{ 'is-featured': featured }"
      variant="filled"
      actionable
      :href="resolveHref(post.url)"
      :aria-label="`阅读《${post.title}》`"
    >
      <img
        v-if="post.image"
        slot="header"
        class="post-card__cover"
        :src="resolveAsset(post.image.src)"
        :alt="post.image.alt"
        :style="{
          objectFit: post.image.fit ?? 'cover',
          objectPosition: post.image.position,
        }"
        loading="lazy"
        decoding="async"
      />

      <div class="post-card__body">
        <div class="post-card__meta">
          <m3e-chip
            v-if="post.category"
            class="post-card__category"
            variant="elevated"
          >
            {{ post.category }}
          </m3e-chip>
          <time v-if="dateLine" :datetime="post.date">{{ dateLine }}</time>
          <span v-if="authorLine" class="post-card__author">{{
            authorLine
          }}</span>
        </div>

        <h3 class="post-card__title">{{ post.title }}</h3>
        <p class="post-card__summary">{{ post.summary }}</p>

        <m3e-chip-set
          v-if="post.tags.length"
          class="post-card__tags"
          role="group"
          aria-label="标签"
        >
          <m3e-chip v-for="tag in post.tags" :key="tag" class="post-card__tag">
            #{{ tag }}
          </m3e-chip>
        </m3e-chip-set>

        <span class="post-card__more" aria-hidden="true">
          阅读文章
          <m3e-icon name="arrow_forward"></m3e-icon>
        </span>
      </div>
    </m3e-card>

    <m3e-chip
      v-if="post.pinned"
      class="post-card__pin"
      variant="elevated"
      aria-hidden="true"
    >
      <m3e-icon slot="icon" name="push_pin" filled></m3e-icon>
      置顶
    </m3e-chip>
  </div>
</template>

<style scoped>
.post-card-wrap {
  position: relative;
  min-inline-size: 0;
}

.post-card {
  --m3e-card-shape: var(--md-sys-shape-corner-medium);
  --m3e-filled-card-container-color: var(--md-sys-color-surface-container-low);
  --m3e-filled-card-text-color: var(--md-sys-color-on-surface);
  --m3e-filled-card-container-elevation: var(--md-sys-elevation-level0);
  --m3e-filled-card-hover-container-elevation: var(--md-sys-elevation-level2);

  display: block;
  /* Natural height: the masonry keeps each card at its own content height
     instead of stretching it to match a row. */
  color: var(--md-sys-color-on-surface);
}

.post-card__cover {
  display: block;
  inline-size: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  transition: transform var(--md-sys-motion-spring-slow-spatial);
}

.post-card:hover .post-card__cover {
  transform: scale(1.025);
}

.post-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--md-sys-measurement-space100);
  inline-size: 100%;
  min-inline-size: 0;
  padding: var(--md-sys-measurement-space250);
}

.post-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--md-sys-measurement-space50) var(--md-sys-measurement-space150);
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-medium-font-size);
  letter-spacing: var(--md-sys-typescale-label-medium-tracking);
}

.post-card__category {
  --m3e-elevated-chip-container-color: var(--md-sys-color-primary-container);
  --m3e-chip-label-text-color: var(--md-sys-color-on-primary-container);
  --m3e-chip-container-height: 28px;
  --m3e-chip-padding-start: var(--md-sys-measurement-space100);
  --m3e-chip-padding-end: var(--md-sys-measurement-space100);
  --m3e-chip-label-text-font-size: var(
    --md-sys-typescale-label-small-font-size
  );
  --m3e-chip-label-text-font-weight: 600;
}

.post-card__author::before {
  margin-inline-end: var(--md-sys-measurement-space150);
  color: var(--md-sys-color-outline);
  content: "·";
}

.post-card__title {
  margin: 0;
  color: var(--md-sys-color-on-surface);
  font-family: var(--vp-font-family-base);
  font-size: var(--md-sys-typescale-title-large-font-size);
  font-weight: var(--md-sys-typescale-emphasized-title-large-font-weight);
  line-height: var(--md-sys-typescale-title-large-line-height);
  letter-spacing: var(--md-sys-typescale-title-large-tracking);
  text-wrap: balance;
}

.post-card__summary {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  letter-spacing: var(--md-sys-typescale-body-medium-tracking);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.post-card__tags {
  margin-block-start: auto;
  padding-block-start: var(--md-sys-measurement-space50);
  --m3e-chip-set-spacing: var(--md-sys-measurement-space75);
}

.post-card__tag {
  --m3e-chip-container-height: 30px;
  --m3e-chip-label-text-color: var(--md-sys-color-on-surface-variant);
  --m3e-chip-label-text-font-size: var(
    --md-sys-typescale-label-small-font-size
  );
  --m3e-chip-label-text-font-weight: 500;
}

.post-card__more {
  display: inline-flex;
  align-items: center;
  gap: var(--md-sys-measurement-space50);
  margin-block-start: var(--md-sys-measurement-space25);
  color: var(--md-sys-color-primary);
  font-size: var(--md-sys-typescale-label-large-font-size);
  font-weight: var(--md-sys-typescale-emphasized-label-large-font-weight);
  --m3e-icon-size: 18px;
}

.post-card__more m3e-icon {
  transition: transform var(--md-sys-motion-spring-fast-spatial);
}

.post-card:hover .post-card__more m3e-icon {
  transform: translateX(4px);
}

.post-card__pin {
  --m3e-elevated-chip-container-color: var(--md-sys-color-tertiary-container);
  --m3e-chip-label-text-color: var(--md-sys-color-on-tertiary-container);
  --m3e-chip-icon-color: var(--md-sys-color-on-tertiary-container);
  --m3e-chip-container-height: 28px;
  --m3e-chip-label-text-font-size: var(
    --md-sys-typescale-label-small-font-size
  );
  --m3e-chip-label-text-font-weight: 650;

  position: absolute;
  inset-block-start: var(--md-sys-measurement-space150);
  inset-inline-start: var(--md-sys-measurement-space150);
  z-index: 2;
  pointer-events: none;
}

.is-featured {
  --m3e-card-shape: var(--md-sys-shape-corner-large-increased);
}

.post-card.is-featured .post-card__cover {
  aspect-ratio: 21 / 9;
}

.post-card.is-featured .post-card__body {
  gap: var(--md-sys-measurement-space150);
  padding: var(--md-sys-measurement-space400);
}

.post-card.is-featured .post-card__title {
  font-size: var(--md-sys-typescale-headline-small-font-size);
  line-height: var(--md-sys-typescale-headline-small-line-height);
}

.post-card.is-featured .post-card__summary {
  -webkit-line-clamp: 4;
}

.post-card.is-featured .post-card__tags {
  margin-block-start: 0;
}

/* The home list is a CSS-columns masonry, so the featured card stays in one
   column band like every other card; it is set apart by its wider cover
   aspect ratio, larger title and longer summary instead of spanning columns. */

@media (prefers-reduced-motion: reduce) {
  .post-card:hover .post-card__cover,
  .post-card:hover .post-card__more m3e-icon {
    transform: none;
  }
}
</style>
