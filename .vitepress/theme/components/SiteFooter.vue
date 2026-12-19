<script setup lang="ts">
import { computed } from "vue";
import { useData, withBase } from "vitepress";
import { useM3EConfig } from "../composables/useM3EConfig";
import { resolveHref } from "../utils/url";
import SocialLinks from "./SocialLinks.vue";

const config = useM3EConfig();
const { site, theme } = useData();

const brandName = computed(() => theme.value.siteTitle || site.value.title);
const brandDescription = computed(() => site.value.description);
const brandLogo = computed(() => {
  const logo = theme.value.logo;
  if (typeof logo === "string") return withBase(logo);
  if (logo && typeof logo === "object") {
    return withBase(logo.light ?? logo.dark ?? "");
  }
  return "";
});

const year = new Date().getFullYear();
const copyright = computed(() =>
  year > config.value.footer.since
    ? `${config.value.footer.since}–${year} ${brandName.value}`
    : `${config.value.footer.since} ${brandName.value}`,
);
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__inner">
      <div class="site-footer__brand">
        <a
          class="site-footer__logo"
          :href="resolveHref('/')"
          aria-label="返回首页"
        >
          <span class="site-footer__logo-label">
            <m3e-avatar v-if="brandLogo" class="site-footer__avatar">
              <img :src="brandLogo" alt="" width="32" height="32" />
            </m3e-avatar>
            <span v-else class="site-footer__logo-fallback" aria-hidden="true">
              <m3e-icon name="deployed_code" filled></m3e-icon>
            </span>
            <span>{{ brandName }}</span>
          </span>
        </a>
        <p class="site-footer__description">{{ brandDescription }}</p>
      </div>

      <nav class="site-footer__links" aria-label="页脚导航">
        <m3e-button
          v-for="link in config.footer.links"
          :key="link.href"
          variant="text"
          size="small"
          :href="resolveHref(link.href)"
        >
          {{ link.label }}
        </m3e-button>
      </nav>

      <div class="site-footer__socials">
        <SocialLinks compact :label="config.footer.socialsLabel" />
      </div>
    </div>

    <div class="site-footer__rule">
      <m3e-divider></m3e-divider>
    </div>

    <div class="site-footer__bottom">
      <p>© {{ copyright }} · {{ config.footer.copyrightSuffix }}</p>
      <p v-if="config.footer.icp" class="site-footer__icp">
        {{ config.footer.icp }}
      </p>
      <p class="site-footer__built">{{ config.footer.builtWith }}</p>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  margin-block-start: var(--md-sys-measurement-space900);
  border-block-start: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface-variant);
}

.site-footer__inner {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: start;
  gap: var(--md-sys-measurement-space400);
  max-inline-size: 1152px;
  margin-inline: auto;
  padding: var(--md-sys-measurement-space500) var(--md-sys-measurement-space300)
    var(--md-sys-measurement-space300);
}

.site-footer__brand {
  display: flex;
  flex-direction: column;
  gap: var(--md-sys-measurement-space100);
}

.site-footer__logo {
  display: inline-flex;
  align-items: center;
  align-self: start;
  min-block-size: 40px;
  /* Keep the avatar on the same inline start as the description and rule
     edge; only the inline end carries the touch-target/hover inset. */
  padding: var(--md-sys-measurement-space75) var(--md-sys-measurement-space100)
    var(--md-sys-measurement-space75) 0;
  border-radius: var(--md-sys-shape-corner-full);
  color: var(--md-sys-color-on-surface);
  text-decoration: none;
  transition:
    background-color var(--md-sys-motion-spring-fast-effects),
    color var(--md-sys-motion-spring-fast-effects);
}

.site-footer__logo:hover {
  background: color-mix(in srgb, var(--md-sys-color-primary) 8%, transparent);
  color: var(--md-sys-color-primary);
}

.site-footer__logo:focus-visible {
  outline: 2px solid var(--md-sys-color-primary);
  outline-offset: 2px;
}

.site-footer__logo-label {
  display: inline-flex;
  align-items: center;
  gap: var(--md-sys-measurement-space100);
}

.site-footer__avatar {
  --m3e-avatar-size: 32px;
  --m3e-avatar-shape: var(--md-sys-shape-corner-small);
  --m3e-avatar-color: var(--md-sys-color-primary-container);
  overflow: hidden;
}

.site-footer__avatar img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}

.site-footer__logo-fallback {
  display: grid;
  place-items: center;
  inline-size: 32px;
  block-size: 32px;
  border-radius: var(--md-sys-shape-corner-small);
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  --m3e-icon-size: 20px;
}

.site-footer__description {
  max-inline-size: 36ch;
  margin: 0;
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
}

.site-footer__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--md-sys-measurement-space25);
}

.site-footer__links,
.site-footer__socials {
  align-self: center;
}

.site-footer__links m3e-button {
  --m3e-text-button-label-text-color: var(--md-sys-color-on-surface-variant);
  --m3e-text-button-hover-label-text-color: var(--md-sys-color-primary);
}

.site-footer__rule {
  max-inline-size: 1152px;
  margin-inline: auto;
  padding-inline: var(--md-sys-measurement-space300);
}

.site-footer__rule m3e-divider {
  --m3e-divider-color: var(--md-sys-color-outline-variant);
  max-inline-size: 1104px;
  margin-inline: auto;
}

.site-footer__bottom {
  display: flex;
  flex-wrap: wrap;
  gap: var(--md-sys-measurement-space100) var(--md-sys-measurement-space300);
  align-items: center;
  max-inline-size: 1152px;
  margin-inline: auto;
  padding: var(--md-sys-measurement-space200) var(--md-sys-measurement-space300)
    var(--md-sys-measurement-space400);
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
}

.site-footer__bottom p {
  margin: 0;
}

.site-footer__built {
  margin-inline-start: auto;
}

@media (max-width: 900px) {
  .site-footer__inner {
    grid-template-columns: 1fr;
    gap: var(--md-sys-measurement-space250);
  }

  .site-footer__links,
  .site-footer__socials {
    align-self: auto;
  }

  .site-footer__links {
    /* Offset the text button's 20px leading inset so its first label shares
       the footer's left edge with the logo, description and social icons. */
    margin-inline-start: calc(-1 * var(--md-sys-measurement-space250));
  }
}

@media (max-width: 560px) {
  .site-footer {
    margin-block-start: var(--md-sys-measurement-space700);
  }

  .site-footer__inner {
    padding: var(--md-sys-measurement-space400)
      var(--md-sys-measurement-space250) var(--md-sys-measurement-space200);
  }

  .site-footer__rule {
    padding-inline: var(--md-sys-measurement-space250);
  }

  .site-footer__bottom {
    padding: var(--md-sys-measurement-space200)
      var(--md-sys-measurement-space250) var(--md-sys-measurement-space300);
  }

  .site-footer__built {
    margin-inline-start: 0;
  }
}
</style>
