<script setup lang="ts">
import { computed } from "vue";
import { data as posts } from "../data/homePosts.data";
import { useM3EConfig } from "../composables/useM3EConfig";
import { resolveHref } from "../utils/url";
import { DEFAULT_STAT_SHAPES } from "../utils/shapes";
import type { M3EShapeName } from "../types/site-config";
import ExpressiveShapeField from "../components/ExpressiveShapeField.vue";
import HomeCarousel from "../components/HomeCarousel.vue";
import OneLiner from "../components/OneLiner.vue";
import PostCard from "../components/PostCard.vue";
import ProfileCard from "../components/ProfileCard.vue";
import SiteFooter from "../components/SiteFooter.vue";

const config = useM3EConfig();
const latest = computed(() => posts.slice(0, config.value.home.latest.limit));

function formatStat(value: string) {
  return value.replaceAll("{postCount}", String(posts.length));
}

function statShape(stat: { shape?: M3EShapeName }, index: number) {
  return stat.shape ?? DEFAULT_STAT_SHAPES[index % DEFAULT_STAT_SHAPES.length]!;
}
</script>

<template>
  <div class="m3e-home">
    <section class="hero" aria-labelledby="hero-title">
      <ExpressiveShapeField variant="hero" />

      <div class="hero__inner">
        <div class="hero__copy">
          <p class="hero__eyebrow">
            <m3e-icon
              :name="config.home.hero.eyebrowIcon"
              filled
              aria-hidden="true"
            ></m3e-icon>
            {{ config.home.hero.eyebrow }}
          </p>

          <h1 id="hero-title" class="hero__title">
            {{ config.home.hero.titleLead }}<br />
            <span class="hero__title-line">
              <span class="hero__accent">{{
                config.home.hero.titleAccent
              }}</span
              ><span class="hero__tail">{{ config.home.hero.titleTail }}</span>
            </span>
          </h1>

          <p class="hero__lede">{{ config.home.hero.description }}</p>

          <div class="hero__actions">
            <m3e-button
              v-for="action in config.home.hero.actions"
              :key="`${action.label}-${action.href}`"
              :href="resolveHref(action.href)"
              :variant="action.variant ?? 'filled'"
              :size="action.size ?? 'medium'"
            >
              <m3e-icon slot="icon" :name="action.icon"></m3e-icon>
              {{ action.label }}
            </m3e-button>
          </div>

          <OneLiner />
        </div>

        <aside class="hero__aside" :aria-label="config.home.hero.asideLabel">
          <component
            v-for="(stat, index) in config.home.hero.stats"
            :key="`${stat.icon}-${index}`"
            :is="stat.href ? 'a' : 'div'"
            class="stat-card"
            :class="[
              `stat-card--${stat.tone ?? 'primary'}`,
              { 'stat-card--link': stat.href },
            ]"
            :href="stat.href ? resolveHref(stat.href) : undefined"
            :aria-label="
              stat.href ? `${formatStat(stat.value)}：${stat.label}` : undefined
            "
          >
            <m3e-shape
              class="stat-card__shape"
              :name="statShape(stat, index)"
              aria-hidden="true"
            ></m3e-shape>
            <div class="stat-card__layout">
              <m3e-icon
                class="stat-card__icon"
                :name="stat.icon"
                filled
                aria-hidden="true"
              ></m3e-icon>
              <span class="stat-card__copy">
                <strong>{{ formatStat(stat.value) }}</strong>
                <span class="stat-card__label">{{ stat.label }}</span>
              </span>
            </div>
          </component>
        </aside>
      </div>
    </section>

    <section class="section home-posts" aria-labelledby="latest-title">
      <div class="section__heading">
        <div>
          <p class="section__eyebrow">
            {{ config.home.latest.eyebrow }}
          </p>
          <h2 id="latest-title">{{ config.home.latest.title }}</h2>
        </div>
        <m3e-button
          :href="resolveHref(config.home.latest.action.href)"
          :variant="config.home.latest.action.variant ?? 'text'"
          :size="config.home.latest.action.size ?? 'small'"
        >
          <m3e-icon
            slot="icon"
            :name="config.home.latest.action.icon"
          ></m3e-icon>
          {{ config.home.latest.action.label }}
        </m3e-button>
      </div>

      <div v-if="latest.length" class="post-grid">
        <PostCard
          v-for="(post, index) in latest"
          :key="post.url"
          :post="post"
          :featured="index === 0"
        />
      </div>
      <p v-else class="empty-state">{{ config.home.latest.empty }}</p>
    </section>

    <section class="section home-reading" aria-labelledby="reading-title">
      <div class="section__heading">
        <div>
          <p class="section__eyebrow">READING</p>
          <h2 id="reading-title">精选文章</h2>
        </div>
      </div>
      <HomeCarousel />
    </section>

    <section class="section home-about" aria-labelledby="about-title">
      <div class="home-about__copy">
        <p class="section__eyebrow">{{ config.home.about.eyebrow }}</p>
        <h2 id="about-title">{{ config.home.about.title }}</h2>
        <p>{{ config.home.about.body }}</p>
        <m3e-button
          :href="resolveHref(config.home.about.action.href)"
          :variant="config.home.about.action.variant ?? 'tonal'"
          :size="config.home.about.action.size ?? 'small'"
        >
          <m3e-icon
            slot="icon"
            :name="config.home.about.action.icon"
          ></m3e-icon>
          {{ config.home.about.action.label }}
        </m3e-button>
      </div>
      <ProfileCard compact />
    </section>

    <SiteFooter />
  </div>
</template>

<style scoped>
.m3e-home {
  /* Shared container insets for the Hero and every home section, so the edge
     spacing and max width stay in lockstep. */
  --m3e-home-max-inline: 1152px;
  --m3e-home-edge-inline: var(--md-sys-measurement-space300);

  background: var(--md-sys-color-surface);
}

.hero {
  position: relative;
  overflow: hidden;
  padding: var(--md-sys-measurement-space500) var(--m3e-home-edge-inline)
    var(--md-sys-measurement-space800);
  border-block-end: 1px solid var(--md-sys-color-outline-variant);
  background:
    radial-gradient(
      circle at 8% 10%,
      color-mix(
        in srgb,
        var(--md-sys-color-primary-container) 60%,
        transparent
      ),
      transparent 40%
    ),
    radial-gradient(
      circle at 92% 0%,
      color-mix(
        in srgb,
        var(--md-sys-color-tertiary-container) 46%,
        transparent
      ),
      transparent 38%
    ),
    var(--md-sys-color-surface);
}

.hero__inner {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(260px, 0.65fr);
  align-items: center;
  gap: var(--md-sys-measurement-space700);
  max-inline-size: var(--m3e-home-max-inline);
  margin-inline: auto;
}

.hero__copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--md-sys-measurement-space250);
  min-inline-size: 0;
}

.hero__eyebrow,
.section__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--md-sys-measurement-space100);
  margin: 0;
  color: var(--md-sys-color-primary);
  font-size: var(--md-sys-typescale-label-medium-font-size);
  font-weight: var(--md-sys-typescale-emphasized-label-medium-font-weight);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.hero__eyebrow {
  --m3e-icon-size: 18px;
}

.hero__title {
  max-inline-size: 14ch;
  margin: 0;
  color: var(--md-sys-color-on-surface);
  font-family: var(--vp-font-family-base);
  font-size: clamp(2.8rem, 7.4vw, 30rem);
  font-weight: 600;
  font-stretch: normal;
  font-optical-sizing: auto;
  line-height: 1.06;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

.hero__title-line {
  display: inline-block;
  white-space: nowrap;
}

.hero__accent {
  position: relative;
  display: inline-block;
  color: var(--md-sys-color-primary);
  font-size: clamp(3rem, 7.8vw, 40rem);
  font-weight: 900;
  font-stretch: 120%;
  font-optical-sizing: auto;
  letter-spacing: -0.05em;
}

.hero__accent::after {
  position: absolute;
  z-index: -1;
  inset-inline: -0.04em;
  inset-block-end: 0.06em;
  block-size: 0.22em;
  border-radius: var(--md-sys-shape-corner-full);
  background: color-mix(
    in srgb,
    var(--md-sys-color-tertiary-container) 68%,
    transparent
  );
  content: "";
}

.hero__tail {
  color: var(--md-sys-color-on-surface);
}

.hero__lede {
  max-inline-size: 54ch;
  margin: 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-large-font-size);
  line-height: 1.75;
  letter-spacing: var(--md-sys-typescale-body-large-tracking);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--md-sys-measurement-space150);
  margin-block: var(--md-sys-measurement-space50)
    var(--md-sys-measurement-space100);
}

/* Landscape: the three stat cards keep the staggered two-column rhythm
   (top-left, top-right pushed down, bottom centred). Portrait switches them
   to a single horizontal row (see the orientation query below). */
.hero__aside {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  gap: var(--md-sys-measurement-space150) var(--md-sys-measurement-space200);
  min-inline-size: 0;
}

.stat-card {
  --stat-shape-color: var(--md-sys-color-primary-container);
  --stat-shape-fg: var(--md-sys-color-on-primary-container);
  --stat-rotate: 0deg;

  position: relative;
  display: block;
  inline-size: 100%;
  aspect-ratio: 1;
  isolation: isolate;
  container-type: inline-size;
  color: var(--stat-shape-fg);
  text-decoration: none;
  transform: rotate(var(--stat-rotate));
  transition: transform var(--md-sys-motion-spring-fast-spatial);
}

.hero__aside > .stat-card:nth-child(1) {
  --stat-rotate: -2.4deg;
}

.hero__aside > .stat-card:nth-child(2) {
  --stat-rotate: 2deg;

  margin-block-start: var(--md-sys-measurement-space400);
}

.hero__aside > .stat-card:nth-child(3) {
  --stat-rotate: -1.2deg;

  grid-column: 1 / -1;
  justify-self: center;
  inline-size: calc(50% - var(--md-sys-measurement-space100));
}

.stat-card__shape {
  --m3e-shape-size: 100%;
  --m3e-shape-container-color: var(--stat-shape-color);
  --m3e-shape-transition:
    clip-path var(--md-sys-motion-spring-slow-effects),
    background-color var(--md-sys-motion-spring-fast-effects);

  position: absolute;
  inset: 0;
  z-index: 0;
  inline-size: 100%;
  block-size: 100%;
  aspect-ratio: auto;
}

.stat-card__layout {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--md-sys-measurement-space75);
  block-size: 100%;
  padding: 22% 18%;
  text-align: center;
}

.stat-card__icon {
  --m3e-icon-size: clamp(20px, 13cqw, 28px);
  color: currentcolor;
}

.stat-card__copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--md-sys-measurement-space25);
  min-inline-size: 0;
}

.stat-card strong {
  font-family: var(--vp-font-family-base);
  font-size: clamp(1.6rem, 16cqw, 2.3rem);
  font-weight: var(--md-sys-typescale-emphasized-headline-medium-font-weight);
  line-height: 1.05;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.stat-card__label {
  color: color-mix(in srgb, currentcolor 82%, transparent);
  font-size: clamp(0.7rem, 6.8cqw, 0.9rem);
  line-height: var(--md-sys-typescale-body-small-line-height);
  text-wrap: balance;
}

.stat-card--tertiary {
  --stat-shape-color: var(--md-sys-color-tertiary-container);
  --stat-shape-fg: var(--md-sys-color-on-tertiary-container);
}

.stat-card--surface {
  --stat-shape-color: var(--md-sys-color-surface-container);
  --stat-shape-fg: var(--md-sys-color-on-surface);
}

.stat-card--surface .stat-card__label {
  color: var(--md-sys-color-on-surface-variant);
}

.stat-card--link {
  --stat-shape-color: var(--md-sys-color-surface-container);
  --stat-shape-fg: var(--md-sys-color-on-surface);
}

.stat-card--link:hover {
  --stat-shape-color: var(--md-sys-color-secondary-container);
  --stat-shape-fg: var(--md-sys-color-on-secondary-container);

  transform: rotate(var(--stat-rotate)) translateY(-2px);
}

.stat-card--link:hover .stat-card__label {
  color: currentcolor;
}

.stat-card--link .stat-card__icon {
  --m3e-icon-size: clamp(18px, 12cqw, 26px);
  color: var(--md-sys-color-primary);
}

.stat-card--link:hover .stat-card__icon {
  color: currentcolor;
}

.stat-card--link strong {
  font-size: clamp(0.95rem, 9.5cqw, 1.3rem);
  font-weight: var(--md-sys-typescale-emphasized-title-medium-font-weight);
  line-height: 1.2;
}

.stat-card--link .stat-card__label {
  color: var(--md-sys-color-on-surface-variant);
}

.stat-card:focus-visible {
  outline: 3px solid var(--md-sys-color-primary);
  outline-offset: 4px;
  border-radius: var(--md-sys-shape-corner-medium);
}

.section {
  max-inline-size: var(--m3e-home-max-inline);
  margin-inline: auto;
  /* The Hero's own bottom padding (space800) is the visual gap; sections
     that follow a bordered hero add their own top padding below. */
  padding: 0 var(--m3e-home-edge-inline) 0;
}

/* The latest section sits right under the Hero's bottom border. The Hero's
   bottom padding alone read as too tight against the heading block, so the
   section adds a full spacing step of its own. */
.home-posts {
  padding-block-start: var(--md-sys-measurement-space700);
}

.section__heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: var(--md-sys-measurement-space300);
  margin-block-end: var(--md-sys-measurement-space300);
}

.section__heading h2 {
  /* The eyebrow sits right above the title; 4px read as a collision. Match
     the about block's 16px eyebrow → title gap so every home section agrees. */
  margin: var(--md-sys-measurement-space200) 0 0;
}

.home-about h2 {
  margin: var(--md-sys-measurement-space50) 0 0;
  color: var(--md-sys-color-on-surface);
  font-family: var(--vp-font-family-base);
  font-size: clamp(
    1.7rem,
    4vw,
    var(--md-sys-typescale-headline-large-font-size)
  );
  font-weight: var(--md-sys-typescale-emphasized-headline-large-font-weight);
  line-height: var(--md-sys-typescale-headline-large-line-height);
  letter-spacing: var(--md-sys-typescale-headline-large-tracking);
}

/* Masonry: CSS multi-columns let each card keep its natural height and
   stagger cards of different heights instead of aligning them into rows.
   The column gap matches the card's block-end margin (20px) so vertical and
   horizontal rhythm agree, mirroring the blog listing. */
.post-grid {
  display: block;
  column-count: 3;
  column-gap: var(--md-sys-measurement-space250);
}

.post-grid > * {
  break-inside: avoid;
  margin-block-end: var(--md-sys-measurement-space250);
}

.empty-state {
  padding: var(--md-sys-measurement-space300);
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--md-sys-color-surface-container);
  color: var(--md-sys-color-on-surface-variant);
}

.home-reading {
  margin-block-start: var(--md-sys-measurement-space900);
}

.home-about {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  align-items: center;
  gap: var(--md-sys-measurement-space600);
  margin-block-start: var(--md-sys-measurement-space900);
  padding-block: var(--md-sys-measurement-space700);
  border-block: 1px solid var(--md-sys-color-outline-variant);
}

.home-about__copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--md-sys-measurement-space150);
}

.home-about__copy p:not(.section__eyebrow) {
  margin: 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-large-font-size);
  line-height: var(--md-sys-typescale-body-large-line-height);
}

.home-about__copy code {
  padding: var(--md-sys-measurement-space25) var(--md-sys-measurement-space75);
  border-radius: var(--md-sys-shape-corner-extra-small);
  background: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface);
  font-size: 0.9em;
}

@media (max-width: 980px) {
  .hero__inner {
    grid-template-columns: 1fr;
    gap: var(--md-sys-measurement-space500);
  }

  .hero__aside {
    max-inline-size: 460px;
  }

  .home-about {
    grid-template-columns: 1fr;
    gap: var(--md-sys-measurement-space300);
  }
}

@media (max-width: 1180px) {
  .post-grid {
    column-count: 2;
  }
}

@media (max-width: 720px) {
  .post-grid {
    column-count: 1;
  }
}

@media (max-width: 560px) {
  .m3e-home {
    --m3e-home-edge-inline: var(--md-sys-measurement-space250);
  }

  .hero {
    padding: var(--md-sys-measurement-space500) var(--m3e-home-edge-inline)
      var(--md-sys-measurement-space600);
  }

  .hero__title {
    font-size: clamp(2.25rem, 10.5vw, 3rem);
  }

  .section {
    padding-inline: var(--m3e-home-edge-inline);
  }

  /* Keep the Hero → latest breathing room on phones too (the mobile
     `.section` rule above must not wipe out the block padding). */
  .home-posts {
    padding-block-start: var(--md-sys-measurement-space500);
  }

  .section__heading {
    align-items: flex-start;
    flex-direction: column;
    gap: var(--md-sys-measurement-space100);
  }

  .home-about {
    margin-block-start: var(--md-sys-measurement-space700);
    padding-block: var(--md-sys-measurement-space500);
  }
}

@media (max-width: 360px) {
  .hero__title {
    font-size: 2rem;
  }
}

/* Portrait: the three stat cards sit in one horizontal row, evenly sized.
   This covers both phones and narrow desktop windows; landscape restores
   the staggered layout above. */
@media (orientation: portrait) {
  .hero__aside {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--md-sys-measurement-space100);
    max-inline-size: none;
  }

  .hero__aside > .stat-card:nth-child(1) {
    --stat-rotate: -2.2deg;
  }

  .hero__aside > .stat-card:nth-child(2) {
    --stat-rotate: 1.6deg;

    margin-block-start: 0;
  }

  .hero__aside > .stat-card:nth-child(3) {
    --stat-rotate: -1.4deg;

    grid-column: auto;
    justify-self: stretch;
    inline-size: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stat-card,
  .stat-card--tertiary,
  .stat-card--link:hover {
    transform: none;
  }
}
</style>
