<script setup lang="ts">
import { useM3EConfig } from "../composables/useM3EConfig";
import { resolveAsset, resolveHref } from "../utils/url";
import SocialLinks from "./SocialLinks.vue";

withDefaults(
  defineProps<{
    compact?: boolean;
    showSocials?: boolean;
    showStatus?: boolean;
  }>(),
  {
    compact: false,
    showSocials: true,
    showStatus: true,
  },
);

const config = useM3EConfig();
</script>

<template>
  <m3e-card
    class="profile-card"
    :class="{ 'is-compact': compact }"
    :variant="compact ? 'filled' : 'outlined'"
  >
    <div class="profile-card__layout">
      <div class="profile-card__media">
        <m3e-avatar class="profile-card__avatar">
          <img
            :src="resolveAsset(config.profile.avatar)"
            :alt="`${config.profile.name} 的头像`"
            width="96"
            height="96"
            loading="lazy"
          />
        </m3e-avatar>
        <span
          v-if="showStatus"
          class="profile-card__status"
          aria-hidden="true"
        ></span>
      </div>

      <div class="profile-card__body">
        <p class="profile-card__eyebrow">{{ config.profile.handle }}</p>
        <component :is="compact ? 'p' : 'h2'" class="profile-card__name">
          {{ config.profile.name }}
        </component>
        <p class="profile-card__role">{{ config.profile.role }}</p>
        <p class="profile-card__bio">{{ config.profile.bio }}</p>

        <m3e-chip-set
          v-if="!compact"
          class="profile-card__skills"
          role="group"
          aria-label="技能"
        >
          <m3e-chip
            v-for="skill in config.profile.skills"
            :key="skill"
            class="profile-card__skill"
          >
            {{ skill }}
          </m3e-chip>
        </m3e-chip-set>

        <div v-if="compact" class="profile-card__actions">
          <m3e-button
            class="profile-card__cta"
            :href="resolveHref(config.profile.cta.href)"
            variant="tonal"
            size="small"
          >
            <m3e-icon slot="icon" name="person"></m3e-icon>
            {{ config.profile.cta.label }}
          </m3e-button>
        </div>
        <SocialLinks v-else-if="showSocials" />
      </div>
    </div>
  </m3e-card>
</template>

<style scoped>
.profile-card {
  --m3e-card-shape: var(--md-sys-shape-corner-large-increased);
  --m3e-outlined-card-container-color: var(
    --md-sys-color-surface-container-low
  );
  --m3e-outlined-card-outline-color: var(--md-sys-color-outline-variant);
  --m3e-outlined-card-text-color: var(--md-sys-color-on-surface);

  display: block;
  inline-size: 100%;
  color: var(--md-sys-color-on-surface);
}

.profile-card__layout {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--md-sys-measurement-space300);
  padding: var(--md-sys-measurement-space300);
}

.profile-card__media {
  position: relative;
  align-self: start;
  justify-self: start;
}

.profile-card__avatar {
  --m3e-avatar-size: clamp(72px, 12vw, 104px);
  --m3e-avatar-color: var(--md-sys-color-primary-container);

  display: block;
  overflow: hidden;
  border: 0;
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-primary-container);
  box-shadow:
    0 0 0 4px var(--md-sys-color-surface-container-lowest),
    var(--md-sys-elevation-level1);
}

.profile-card__avatar img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}

.profile-card__status {
  position: absolute;
  inset-block-end: 4px;
  inset-inline-end: 4px;
  inline-size: 16px;
  block-size: 16px;
  border: 3px solid var(--md-sys-color-surface-container-low);
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-tertiary);
}

.profile-card__body {
  display: flex;
  flex-direction: column;
  gap: var(--md-sys-measurement-space100);
  min-inline-size: 0;
}

.profile-card__eyebrow {
  margin: 0;
  color: var(--md-sys-color-primary);
  font-size: var(--md-sys-typescale-label-medium-font-size);
  font-weight: var(--md-sys-typescale-emphasized-label-medium-font-weight);
  letter-spacing: var(--md-sys-typescale-label-medium-tracking);
  text-transform: uppercase;
}

.profile-card__name {
  margin: 0;
  font-family: var(--vp-font-family-base);
  font-size: var(--md-sys-typescale-headline-medium-font-size);
  font-weight: var(--md-sys-typescale-emphasized-headline-medium-font-weight);
  line-height: var(--md-sys-typescale-headline-medium-line-height);
  letter-spacing: var(--md-sys-typescale-headline-medium-tracking);
}

.profile-card__role {
  margin: calc(-1 * var(--md-sys-measurement-space50)) 0 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

.profile-card__bio {
  max-inline-size: 52ch;
  margin: var(--md-sys-measurement-space100) 0 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-large-font-size);
  line-height: var(--md-sys-typescale-body-large-line-height);
  letter-spacing: var(--md-sys-typescale-body-large-tracking);
}

.profile-card__skills {
  margin-block: var(--md-sys-measurement-space150)
    var(--md-sys-measurement-space50);
  --m3e-chip-set-spacing: var(--md-sys-measurement-space75);
}

.profile-card__skill {
  --m3e-chip-label-text-color: var(--md-sys-color-on-secondary-container);
  --m3e-chip-container-height: 32px;
  --m3e-chip-label-text-font-size: var(
    --md-sys-typescale-label-medium-font-size
  );
  --m3e-chip-label-text-font-weight: 500;
}

.profile-card__actions {
  margin-block-start: var(--md-sys-measurement-space100);
}

.profile-card__cta {
  --m3e-tonal-button-container-color: var(--md-sys-color-surface);
  --m3e-tonal-button-label-text-color: var(--md-sys-color-on-surface);
  --m3e-tonal-button-icon-color: var(--md-sys-color-on-surface);
  --m3e-tonal-button-hover-state-layer-color: var(--md-sys-color-on-surface);
  --m3e-tonal-button-focus-state-layer-color: var(--md-sys-color-on-surface);
}

.is-compact {
  --m3e-filled-card-container-color: var(--md-sys-color-secondary-container);
  --m3e-filled-card-text-color: var(--md-sys-color-on-secondary-container);
  --m3e-filled-card-hover-state-layer-color: var(
    --md-sys-color-on-secondary-container
  );
  --m3e-filled-card-focus-state-layer-color: var(
    --md-sys-color-on-secondary-container
  );
  --m3e-card-shape: var(--md-sys-shape-corner-extra-large);
}

.is-compact .profile-card__layout {
  gap: var(--md-sys-measurement-space250);
}

.is-compact .profile-card__avatar {
  --m3e-avatar-size: 72px;
  background: var(--md-sys-color-surface-container-highest);
  box-shadow:
    0 0 0 4px var(--md-sys-color-secondary-container),
    var(--md-sys-elevation-level1);
}

.is-compact .profile-card__status,
.is-compact .profile-card__eyebrow {
  display: none;
}

.is-compact .profile-card__name {
  font-size: var(--md-sys-typescale-title-large-font-size);
  line-height: var(--md-sys-typescale-title-large-line-height);
}

.is-compact .profile-card__role,
.is-compact .profile-card__bio {
  color: var(--md-sys-color-on-secondary-container);
}

.is-compact .profile-card__bio {
  margin-block-start: var(--md-sys-measurement-space25);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

@media (max-width: 520px) {
  .profile-card__layout {
    grid-template-columns: 1fr;
    padding: var(--md-sys-measurement-space250);
  }

  .profile-card__avatar {
    --m3e-avatar-size: 72px;
  }
}
</style>
