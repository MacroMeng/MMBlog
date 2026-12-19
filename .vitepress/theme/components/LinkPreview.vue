<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useData, useRoute } from "vitepress";
import type {
  LinkSummary,
  LinkSummaryIndex,
  LinkSummaryPayload,
} from "../types/link-summary";

const LINK_SELECTOR =
  "a.m3e-link--external[data-link-preview], a.m3e-interwiki[data-link-preview]";
const SHOW_DELAY = 140;
const HIDE_DELAY = 120;

const { site } = useData();
const route = useRoute();

const panel = ref<HTMLElement | null>(null);
const status = ref<"idle" | "loading" | "ready" | "error">("idle");
const url = ref("");
const host = ref("");
const summary = ref<LinkSummary | null>(null);
const imageLoaded = ref(false);
const imageError = ref(false);

let activeLink: HTMLElement | null = null;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
let requestTicket = 0;

const baseUrl = () => `${site.value.base ?? "/"}`.replace(/\/?$/, "/");

const summaryRequests = new Map<string, Promise<LinkSummary | null>>();
let indexRequest: Promise<Record<string, LinkSummary>> | null = null;

function readStaticIndex(): Promise<Record<string, LinkSummary>> {
  if (!indexRequest) {
    indexRequest = fetch(`${baseUrl()}link-summaries.json`)
      .then((response) =>
        response.ok ? (response.json() as Promise<LinkSummaryIndex>) : null,
      )
      .then((index) => index?.summaries ?? {})
      .catch(() => ({}));
  }
  return indexRequest;
}

async function loadSummary(target: string): Promise<LinkSummary | null> {
  const cached = summaryRequests.get(target);
  if (cached) return cached;

  const request = (async () => {
    // Development server: the link-summary REST API reads the page's
    // <meta> tags server-side (no CORS problem). Static builds fall back to
    // the pre-computed index written by scripts/generate-link-summary.ts.
    try {
      const response = await fetch(
        `${baseUrl()}api/link-summary?url=${encodeURIComponent(target)}`,
        { headers: { Accept: "application/json" } },
      );
      if (response.ok) {
        const payload = (await response.json()) as LinkSummaryPayload;
        if (payload.ok) return payload.summary;
      }
    } catch {
      // No API server (a plain static host): use the static index below.
    }
    const index = await readStaticIndex();
    return index[target] ?? null;
  })();

  summaryRequests.set(target, request);
  return request;
}

function linkFromTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const link = target.closest(LINK_SELECTOR);
  return link instanceof HTMLElement ? link : null;
}

function clearShowTimer() {
  if (showTimer !== undefined) window.clearTimeout(showTimer);
  showTimer = undefined;
}

function clearHideTimer() {
  if (hideTimer !== undefined) window.clearTimeout(hideTimer);
  hideTimer = undefined;
}

async function openFor(link: HTMLElement) {
  clearShowTimer();
  clearHideTimer();
  activeLink = link;
  url.value = link.dataset.linkPreview ?? link.getAttribute("href") ?? "";
  host.value = link.dataset.linkPreviewHost ?? "";
  summary.value = null;
  imageLoaded.value = false;
  imageError.value = false;
  status.value = "loading";
  const ticket = ++requestTicket;

  await nextTick();
  const element = panel.value as any;
  if (ticket !== requestTicket) return;
  await element?.show?.(link);

  const result = await loadSummary(url.value);
  if (ticket !== requestTicket) return;
  if (result) {
    summary.value = result;
    status.value = "ready";
  } else {
    status.value = "error";
  }
  await nextTick();
  // Re-measure after the async body arrives: the panel may need to flip.
  if (ticket === requestTicket && activeLink === link)
    await element?.show?.(link);
}

function scheduleShow(link: HTMLElement) {
  clearShowTimer();
  clearHideTimer();
  showTimer = window.setTimeout(() => void openFor(link), SHOW_DELAY);
}

function scheduleHide() {
  clearHideTimer();
  hideTimer = window.setTimeout(() => dismiss(), HIDE_DELAY);
}

function cancelHide() {
  clearHideTimer();
}

function dismiss() {
  clearShowTimer();
  clearHideTimer();
  requestTicket++;
  activeLink = null;
  (panel.value as any)?.hide?.();
  status.value = "idle";
  summary.value = null;
  imageLoaded.value = false;
  imageError.value = false;
}

function onPointerOver(event: PointerEvent) {
  const link = linkFromTarget(event.target);
  if (!link) return;
  clearHideTimer();
  if (
    link === activeLink &&
    (status.value === "loading" || status.value === "ready")
  )
    return;
  scheduleShow(link);
}

function onPointerOut(event: PointerEvent) {
  const link = linkFromTarget(event.target);
  if (!link) return;
  const related = event.relatedTarget as Node | null;
  if (related && (link.contains(related) || panel.value?.contains(related)))
    return;
  scheduleHide();
}

function onFocusIn(event: FocusEvent) {
  const link = linkFromTarget(event.target);
  if (!link) return;
  if (
    link === activeLink &&
    (status.value === "loading" || status.value === "ready")
  )
    return;
  clearShowTimer();
  clearHideTimer();
  void openFor(link);
}

function onFocusOut(event: FocusEvent) {
  const link = linkFromTarget(event.target);
  if (!link) return;
  const related = event.relatedTarget as Node | null;
  if (related && panel.value?.contains(related)) return;
  scheduleHide();
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && activeLink) dismiss();
}

function onImageLoad() {
  imageLoaded.value = true;
}

function onImageError() {
  imageError.value = true;
}

function onPanelToggle(event: Event) {
  if ((event as any).newState === "closed" && activeLink) {
    activeLink = null;
    status.value = "idle";
    summary.value = null;
    imageLoaded.value = false;
    imageError.value = false;
  }
}

const siteLabel = computed(
  () => summary.value?.siteName || host.value || url.value,
);

const faviconSrc = computed(() => {
  if (summary.value?.favicon) return summary.value.favicon;
  if (!host.value) return "";
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host.value)}&sz=64`;
});

const displayUrl = computed(() => {
  try {
    const parsed = new URL(url.value);
    const path = parsed.pathname === "/" ? "" : parsed.pathname;
    return `${parsed.hostname.replace(/^www\./i, "")}${path}`;
  } catch {
    return url.value;
  }
});

onMounted(() => {
  document.addEventListener("pointerover", onPointerOver, { passive: true });
  document.addEventListener("pointerout", onPointerOut, { passive: true });
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);
  document.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerover", onPointerOver);
  document.removeEventListener("pointerout", onPointerOut);
  document.removeEventListener("focusin", onFocusIn);
  document.removeEventListener("focusout", onFocusOut);
  document.removeEventListener("keydown", onKeydown);
  dismiss();
});

watch(
  () => route.path,
  () => dismiss(),
);
</script>

<template>
  <m3e-floating-panel
    id="m3e-link-preview"
    ref="panel"
    class="m3e-link-preview"
    role="dialog"
    aria-label="链接摘要"
    scroll-strategy="hide"
    :anchor-offset="10"
    @pointerenter="cancelHide"
    @pointerleave="scheduleHide"
    @toggle="onPanelToggle"
  >
    <m3e-card
      v-if="status !== 'idle'"
      class="m3e-link-preview__card"
      variant="elevated"
    >
      <div
        v-if="summary?.image && !imageError"
        slot="header"
        class="m3e-link-preview__media"
        :aria-busy="!imageLoaded"
      >
        <m3e-skeleton
          class="m3e-link-preview__skeleton"
          animation="wave"
          shape="rounded"
          :loaded="imageLoaded"
        >
          <img
            class="m3e-link-preview__image"
            :src="summary.image"
            :alt="summary.imageAlt || `${summary.title} 的社交预览图`"
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
            @load="onImageLoad"
            @error="onImageError"
          />
        </m3e-skeleton>
      </div>

      <div slot="content" class="m3e-link-preview__body">
        <div class="m3e-link-preview__source">
          <m3e-avatar class="m3e-link-preview__favicon" aria-hidden="true">
            <img
              v-if="faviconSrc"
              :src="faviconSrc"
              alt=""
              width="20"
              height="20"
              loading="lazy"
              decoding="async"
              referrerpolicy="no-referrer"
            />
          </m3e-avatar>
          <span class="m3e-link-preview__site">{{ siteLabel }}</span>
        </div>

        <template v-if="status === 'ready' && summary">
          <m3e-heading
            class="m3e-link-preview__title"
            :level="3"
            size="small"
            variant="title"
          >
            {{ summary.title }}
          </m3e-heading>
          <p v-if="summary.description" class="m3e-link-preview__description">
            {{ summary.description }}
          </p>
          <p
            v-else
            class="m3e-link-preview__description m3e-link-preview__description--empty"
          >
            该网页没有提供简介。
          </p>
        </template>

        <template v-else-if="status === 'loading'">
          <p class="m3e-link-preview__status">正在获取网页摘要…</p>
          <m3e-linear-progress-indicator
            class="m3e-link-preview__progress"
            variant="wavy"
            mode="indeterminate"
            aria-label="正在获取网页摘要"
          ></m3e-linear-progress-indicator>
        </template>

        <template v-else>
          <p class="m3e-link-preview__status">暂时无法获取该网页的摘要。</p>
        </template>
      </div>

      <div slot="actions" class="m3e-link-preview__actions">
        <span class="m3e-link-preview__url" :title="url">{{ displayUrl }}</span>
        <m3e-button
          class="m3e-link-preview__jump"
          variant="filled"
          size="small"
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          @click="dismiss"
        >
          前往
          <m3e-icon slot="trailing-icon" name="arrow_outward"></m3e-icon>
        </m3e-button>
      </div>
    </m3e-card>
  </m3e-floating-panel>
</template>

<style scoped>
.m3e-link-preview {
  --m3e-floating-panel-container-color: transparent;
  --m3e-floating-panel-container-elevation: none;
  --m3e-floating-panel-container-padding-block: 0;
  --m3e-floating-panel-container-padding-inline: 0;
  --m3e-floating-panel-container-max-width: min(23rem, calc(100vw - 2rem));
  --m3e-floating-panel-container-min-width: min(18rem, calc(100vw - 2rem));
  --m3e-floating-panel-container-max-height: min(34rem, calc(100vh - 2rem));
  inline-size: min(23rem, calc(100vw - 2rem));
  z-index: 70;
}

.m3e-link-preview__card {
  inline-size: 100%;
  /* One radius for the card, the media frame, the skeleton and the image. */
  --m3e-link-preview-shape: var(--md-sys-shape-corner-large);
  --m3e-card-shape: var(--m3e-link-preview-shape);
}

.m3e-link-preview__media {
  position: relative;
  aspect-ratio: 1.91 / 1;
  inline-size: 100%;
  overflow: hidden;
  border-radius: var(--m3e-link-preview-shape);
  background: var(--md-sys-color-surface-container-high);
}

.m3e-link-preview__skeleton {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  --m3e-skeleton-color: var(--md-sys-color-surface-container-high);
  --m3e-skeleton-accent-color: var(--md-sys-color-on-surface);
  --m3e-skeleton-rounded-shape: var(--m3e-link-preview-shape);
}

.m3e-link-preview__image {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  border-radius: var(--m3e-link-preview-shape);
}

.m3e-link-preview__body {
  display: flex;
  flex-direction: column;
  gap: var(--md-sys-measurement-space100);
}

.m3e-link-preview__source {
  display: flex;
  align-items: center;
  gap: var(--md-sys-measurement-space100);
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-medium-font-size);
  line-height: var(--md-sys-typescale-label-medium-line-height);
}

.m3e-link-preview__favicon {
  --m3e-avatar-size: 20px;
  --m3e-avatar-shape: var(--md-sys-shape-corner-extra-small);
  --m3e-avatar-color: var(--md-sys-color-surface-container-high);
  flex: none;
}

.m3e-link-preview__site {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m3e-link-preview__title {
  margin: 0;
  color: var(--md-sys-color-on-surface);
}

.m3e-link-preview__description {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.m3e-link-preview__description--empty {
  font-style: italic;
}

.m3e-link-preview__status {
  margin: 0;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-medium-font-size);
}

.m3e-link-preview__progress {
  inline-size: 100%;
}

.m3e-link-preview__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--md-sys-measurement-space100);
  inline-size: 100%;
}

.m3e-link-preview__url {
  min-inline-size: 0;
  overflow: hidden;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-small-font-size);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m3e-link-preview__jump {
  flex: none;
}
</style>
