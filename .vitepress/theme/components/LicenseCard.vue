<script setup lang="ts">
import { computed } from "vue";
import { useData, withBase } from "vitepress";

interface LicenseInfo {
  name: string;
  short: string;
  url: string;
  icon: string;
  /** Creative Commons mark, shown beside the Material icon for CC licenses. */
  ccIcons: string[];
}

const licenses: Record<string, LicenseInfo> = {
  "CC-BY-4.0": {
    name: "Creative Commons Attribution 4.0 International",
    short: "CC BY 4.0",
    url: "https://creativecommons.org/licenses/by/4.0/",
    icon: "copyright",
    ccIcons: ["cc", "by"],
  },
  "CC-BY-SA-4.0": {
    name: "Creative Commons Attribution-ShareAlike 4.0 International",
    short: "CC BY-SA 4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
    icon: "copyright",
    ccIcons: ["cc", "by", "sa"],
  },
  "CC-BY-NC-4.0": {
    name: "Creative Commons Attribution-NonCommercial 4.0 International",
    short: "CC BY-NC 4.0",
    url: "https://creativecommons.org/licenses/by-nc/4.0/",
    icon: "copyright",
    ccIcons: ["cc", "by", "nc"],
  },
  "CC0-1.0": {
    name: "Creative Commons Zero 1.0 Universal",
    short: "CC0 1.0",
    url: "https://creativecommons.org/publicdomain/zero/1.0/",
    icon: "public",
    ccIcons: ["zero"],
  },
  MIT: {
    name: "MIT License",
    short: "MIT",
    url: "https://opensource.org/license/mit",
    icon: "code",
    ccIcons: [],
  },
  "All-Rights-Reserved": {
    name: "All rights reserved",
    short: "保留所有权利",
    url: "",
    icon: "lock",
    ccIcons: [],
  },
};

const { frontmatter } = useData();

const licenseKey = computed(() => {
  const value = frontmatter.value.license;
  return typeof value === "string" ? value.trim() : "";
});

const info = computed<LicenseInfo | null>(() => {
  if (!licenseKey.value) return null;
  const known = licenses[licenseKey.value];
  if (known) {
    const customUrl = frontmatter.value.licenseUrl;
    return typeof customUrl === "string" ? { ...known, url: customUrl } : known;
  }
  return {
    name: licenseKey.value,
    short: licenseKey.value,
    url:
      typeof frontmatter.value.licenseUrl === "string"
        ? frontmatter.value.licenseUrl
        : "",
    icon: "description",
    ccIcons: [],
  };
});

function ccIconSrc(name: string) {
  return withBase(`/licenses/${name}.svg`);
}
</script>

<template>
  <m3e-card
    v-if="info"
    class="license-card"
    variant="outlined"
    aria-labelledby="license-card-title"
  >
    <div class="license-card__inner">
      <div class="license-card__icons" aria-hidden="true">
        <template v-if="info.ccIcons.length">
          <img
            v-for="icon in info.ccIcons"
            :key="icon"
            class="license-card__cc-icon"
            :src="ccIconSrc(icon)"
            :alt="`Creative Commons ${icon} 图标`"
            width="24"
            height="24"
            loading="lazy"
            decoding="async"
          />
        </template>
        <span v-else class="license-card__icon">
          <m3e-icon :name="info.icon" filled></m3e-icon>
        </span>
      </div>

      <div class="license-card__body">
        <p id="license-card-title" class="license-card__eyebrow">许可协议</p>
        <p class="license-card__title">{{ info.short }}</p>
        <p class="license-card__name">{{ info.name }}</p>
      </div>

      <m3e-button
        v-if="info.url"
        class="license-card__link"
        variant="text"
        size="small"
        :href="info.url"
        target="_blank"
        rel="license noreferrer noopener"
        :aria-label="`查看 ${info.short} 协议全文`"
      >
        查看协议
        <m3e-icon slot="trailing-icon" name="arrow_outward"></m3e-icon>
      </m3e-button>
    </div>
  </m3e-card>
</template>

<style scoped>
.license-card {
  --m3e-card-shape: var(--md-sys-shape-corner-large);
  --m3e-outlined-card-container-color: var(
    --md-sys-color-surface-container-low
  );
  --m3e-outlined-card-outline-color: var(--md-sys-color-outline-variant);
  --m3e-outlined-card-text-color: var(--md-sys-color-on-surface);

  display: block;
  margin-block: var(--md-sys-measurement-space400)
    var(--md-sys-measurement-space100);
}

.license-card__inner {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--md-sys-measurement-space150);
  padding: var(--md-sys-measurement-space200);
}

.license-card__icons {
  /* Hug the marks: a fixed 48px box overflowed as soon as a licence carried
     more than two CC glyphs (CC BY-SA = 3 × 24px + gaps). With 12px padding
     around the 24px marks, the single-icon case still lands on 48 × 48. */
  display: inline-flex;
  align-items: center;
  gap: var(--md-sys-measurement-space75);
  inline-size: fit-content;
  block-size: auto;
  padding: var(--md-sys-measurement-space150);
  justify-content: center;
  border-radius: var(--md-sys-shape-corner-medium);
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
}

.license-card__cc-icon {
  display: block;
  flex: none;
  inline-size: 24px;
  block-size: 24px;
}

/* Material-icon fallback (licences without CC marks): the wrapper already
   provides the padded container, so the glyph must not draw a second box. */
.license-card__icon {
  display: grid;
  place-items: center;
  inline-size: 24px;
  block-size: 24px;
  border-radius: 0;
  background: transparent;
  color: inherit;
  --m3e-icon-size: 24px;
}

.license-card__body {
  min-inline-size: 0;
}

.license-card__eyebrow {
  margin: 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-medium-font-size);
  font-weight: var(--md-sys-typescale-emphasized-label-medium-font-weight);
  letter-spacing: var(--md-sys-typescale-label-medium-tracking);
}

.license-card__title {
  margin: var(--md-sys-measurement-space25) 0 0;
  color: var(--md-sys-color-on-surface);
  font-size: var(--md-sys-typescale-title-medium-font-size);
  font-weight: var(--md-sys-typescale-emphasized-title-medium-font-weight);
  line-height: var(--md-sys-typescale-title-medium-line-height);
}

.license-card__name {
  margin: var(--md-sys-measurement-space25) 0 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
  line-height: var(--md-sys-typescale-body-small-line-height);
}

.license-card__link {
  --m3e-text-button-label-text-color: var(--md-sys-color-primary);
  --m3e-text-button-icon-color: var(--md-sys-color-primary);
}

@media (max-width: 560px) {
  .license-card__inner {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .license-card__link {
    grid-column: 1 / -1;
    justify-self: start;
  }
}
</style>
