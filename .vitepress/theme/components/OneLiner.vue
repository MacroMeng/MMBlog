<script setup lang="ts">
import { onMounted, ref } from "vue";
import { withBase } from "vitepress";
import { useM3EConfig } from "../composables/useM3EConfig";
import type { OneLinerQuote } from "../types/site-config";

const config = useM3EConfig();
const quote = ref<OneLinerQuote>({ ...config.value.oneLiner.fallback });
const quotes = ref<OneLinerQuote[]>([]);
const loading = ref(false);
const usedFallback = ref(true);

function pickQuote() {
  if (!quotes.value.length) return;

  const pool =
    quotes.value.length > 1
      ? quotes.value.filter((item) => item.text !== quote.value.text)
      : quotes.value;

  quote.value =
    pool[Math.floor(Math.random() * pool.length)] ??
    config.value.oneLiner.fallback;
  usedFallback.value = false;
}

async function loadQuotes() {
  if (loading.value || typeof fetch !== "function") return;
  loading.value = true;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(withBase(config.value.oneLiner.source), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = (await response.json()) as { quotes?: OneLinerQuote[] };
    if (!Array.isArray(data.quotes)) throw new Error("Invalid one-liner file");

    quotes.value = data.quotes.filter(
      (item) =>
        typeof item?.text === "string" &&
        item.text.trim() &&
        typeof item.from === "string",
    );

    if (!quotes.value.length) throw new Error("No one-liners");

    pickQuote();
  } catch {
    // The SSR fallback stays visible if the local file is missing.
  } finally {
    window.clearTimeout(timeout);
    loading.value = false;
  }
}

function refreshQuote() {
  if (loading.value) return;
  if (quotes.value.length) {
    pickQuote();
    return;
  }
  void loadQuotes();
}

onMounted(() => {
  void loadQuotes();
});
</script>

<template>
  <m3e-card class="one-liner" variant="outlined">
    <div class="one-liner__inner">
      <m3e-icon
        class="one-liner__mark"
        name="format_quote"
        filled
        aria-hidden="true"
      ></m3e-icon>

      <div class="one-liner__content">
        <p id="one-liner-label" class="one-liner__label">
          {{ config.oneLiner.label }}
        </p>
        <Transition name="quote" mode="out-in">
          <blockquote
            :key="quote.text"
            class="one-liner__quote"
            aria-live="polite"
          >
            <p>{{ quote.text }}</p>
            <footer>
              —— {{ quote.from
              }}<template v-if="quote.fromWho"> · {{ quote.fromWho }}</template>
              <span v-if="usedFallback" class="one-liner__fallback">
                {{ config.oneLiner.offlineLabel }}
              </span>
            </footer>
          </blockquote>
        </Transition>
      </div>

      <m3e-icon-button
        class="one-liner__refresh"
        variant="standard"
        size="medium"
        :disabled="loading"
        :aria-label="
          loading ? config.oneLiner.loadingLabel : config.oneLiner.refreshLabel
        "
        :title="config.oneLiner.refreshLabel"
        @click="refreshQuote"
      >
        <m3e-icon
          :class="{ 'is-spinning': loading }"
          name="refresh"
          aria-hidden="true"
        ></m3e-icon>
      </m3e-icon-button>
    </div>
  </m3e-card>
</template>

<style scoped>
.one-liner {
  --m3e-card-shape: var(--md-sys-shape-corner-extra-large);
  --m3e-outlined-card-container-color: color-mix(
    in srgb,
    var(--md-sys-color-surface-container) 82%,
    transparent
  );
  --m3e-outlined-card-outline-color: var(--md-sys-color-outline-variant);
  --m3e-outlined-card-text-color: var(--md-sys-color-on-surface);

  display: block;
  max-inline-size: 620px;
  backdrop-filter: blur(16px);
}

.one-liner__inner {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--md-sys-measurement-space200);
  padding: var(--md-sys-measurement-space250) var(--md-sys-measurement-space250)
    var(--md-sys-measurement-space250) var(--md-sys-measurement-space300);
}

.one-liner__mark {
  --m3e-icon-size: 28px;
  align-self: start;
  color: var(--md-sys-color-primary);
}

.one-liner__label {
  margin: 0 0 var(--md-sys-measurement-space50);
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-medium-font-size);
  font-weight: var(--md-sys-typescale-emphasized-label-medium-font-weight);
  letter-spacing: var(--md-sys-typescale-label-medium-tracking);
}

.one-liner__quote {
  margin: 0;
}

.one-liner__quote p {
  margin: 0;
  color: var(--md-sys-color-on-surface);
  font-size: var(--md-sys-typescale-body-large-font-size);
  line-height: var(--md-sys-typescale-body-large-line-height);
}

.one-liner__quote footer {
  margin-block-start: var(--md-sys-measurement-space50);
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-small-font-size);
}

.one-liner__fallback {
  opacity: 0.75;
}

.one-liner__refresh {
  --m3e-standard-icon-button-icon-color: var(--md-sys-color-primary);
  --m3e-icon-size: 22px;
}

.is-spinning {
  animation: spin 900ms linear infinite;
}

.quote-enter-active,
.quote-leave-active {
  transition:
    opacity var(--md-sys-motion-spring-fast-effects),
    transform var(--md-sys-motion-spring-fast-spatial);
}

.quote-enter-from,
.quote-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}

@media (max-width: 560px) {
  .one-liner {
    inline-size: 100%;
  }

  .one-liner__inner {
    grid-template-columns: auto minmax(0, 1fr);
    padding: var(--md-sys-measurement-space200);
  }

  .one-liner__refresh {
    grid-column: 2;
    justify-self: end;
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-spinning {
    animation: none;
  }
}
</style>
