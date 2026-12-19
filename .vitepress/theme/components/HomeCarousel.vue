<script setup lang="ts">
import { computed } from "vue";
import { data as posts } from "../data/homePosts.data";
import type { HomePost } from "../types/post";
import { resolveAsset, resolveHref } from "../utils/url";

/** Posts with a cover image, narrowed so the template can use `image` safely. */
const coverPosts = computed<HomePost[]>(() =>
  posts
    .filter((post) => post.image)
    .map((post) => ({ ...post, image: post.image! })),
);
</script>

<template>
  <m3e-carousel
    v-if="coverPosts.length"
    class="home-carousel"
    variant="multi-browse"
    aria-label="精选文章"
  >
    <m3e-carousel-item
      v-for="post in coverPosts"
      :key="post.url"
      class="home-carousel__item"
      :href="resolveHref(post.url)"
      :label="`阅读《${post.title}》`"
    >
      <img
        class="home-carousel__media"
        :src="resolveAsset(post.image!.src)"
        :alt="post.image!.alt"
        :style="{
          objectFit: post.image!.fit ?? 'cover',
          objectPosition: post.image!.position,
        }"
        loading="lazy"
        decoding="async"
      />
      <span slot="title">{{ post.title }}</span>
      <span slot="subtitle">{{ post.summary }}</span>
    </m3e-carousel-item>
  </m3e-carousel>
</template>

<style scoped>
.home-carousel {
  --m3e-carousel-item-scrim-opacity: 0.62;
  --m3e-carousel-item-shape: var(--md-sys-shape-corner-large);
  --m3e-carousel-item-text-color: var(--md-sys-color-on-surface);
  --m3e-carousel-item-title-font-size: var(
    --md-sys-typescale-title-large-font-size
  );
  --m3e-carousel-item-subtitle-font-size: var(
    --md-sys-typescale-body-small-font-size
  );
  --m3e-carousel-item-hover-elevation: var(--md-sys-elevation-level2);

  display: block;
  inline-size: 100%;
}

.home-carousel__item {
  --m3e-carousel-item-shape: var(--md-sys-shape-corner-large);

  transition: transform var(--md-sys-motion-spring-slow-spatial);
}

.home-carousel__item:hover {
  --m3e-carousel-item-shape: var(--md-sys-shape-corner-extra-large);
}

.home-carousel__media {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  transition: transform var(--md-sys-motion-spring-slow-spatial);
}

.home-carousel__item:hover .home-carousel__media {
  transform: scale(1.04);
}

@media (prefers-reduced-motion: reduce) {
  .home-carousel__item,
  .home-carousel__media {
    transition: none;
    transform: none;
  }
}
</style>
