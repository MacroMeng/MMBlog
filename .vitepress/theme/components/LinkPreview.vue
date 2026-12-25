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
import { faviconCandidates } from "../../plugins/favicon";
import type {
  LinkSummary,
  LinkSummaryIndex,
  LinkSummaryPayload,
} from "../types/link-summary";
// Registers the M3E loading indicator used for the social preview overlay.
import "@m3e/web/loading-indicator";

const LINK_SELECTOR =
  "a.m3e-link--external[data-link-preview], a.m3e-interwiki[data-link-preview]";
const SHOW_DELAY = 140;
const HIDE_DELAY = 120;
const COARSE_POINTER_QUERY = "(hover: none), (pointer: coarse)";
const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
// Breathing room between the panel and the viewport edge, matching the
// `calc(100vw - 2rem)` width cap below.
const VIEWPORT_MARGIN = 16;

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
let panelObserver: MutationObserver | undefined;
let panelResizeObserver: ResizeObserver | undefined;
// True while the card was opened by a touch tap, so it stays open until the
// user taps elsewhere, the card itself or presses Escape.
let touchOpened = false;
let lastPointerType: string | null = null;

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
  faviconOverride.value = "";
  faviconFailed.value = false;
  status.value = "loading";
  const ticket = ++requestTicket;

  await nextTick();
  const element = panel.value as any;
  if (ticket !== requestTicket) return;
  await element?.show?.(link);
  clampPanel();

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
  if (ticket === requestTicket && activeLink === link) {
    await element?.show?.(link);
    clampPanel();
  }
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
  touchOpened = false;
  (panel.value as any)?.hide?.();
  status.value = "idle";
  summary.value = null;
  imageLoaded.value = false;
  imageError.value = false;
  faviconOverride.value = "";
  faviconFailed.value = false;
}

function isCoarsePointer() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia(COARSE_POINTER_QUERY).matches
  );
}

function isFinePointer() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia(FINE_POINTER_QUERY).matches
  );
}

function isTouchDevice() {
  return (
    isCoarsePointer() ||
    (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0)
  );
}

/**
 * A click is a touch tap when the pointer type says so, or when the primary
 * pointer is coarse. Touchscreen laptops with a fine pointer keep the desktop
 * hover/click behaviour.
 */
function isTouchTap(event: MouseEvent) {
  const pointerType = (event as PointerEvent).pointerType ?? lastPointerType;
  if (pointerType === "touch") return true;
  if (pointerType === "mouse" || pointerType === "pen") return false;
  if (isCoarsePointer()) return true;
  return isTouchDevice() && !isFinePointer();
}

function onPointerDown(event: PointerEvent) {
  lastPointerType = event.pointerType;
}

/**
 * Capture-phase document click handler. On touch a tap on a preview-decorated
 * link opens the card and never navigates; tapping elsewhere closes an open
 * touch-opened card. The panel's own controls (the "前往" button, the close
 * button, the card body) are left untouched.
 */
function onDocumentClick(event: MouseEvent) {
  if (!isTouchTap(event)) return;

  const link = linkFromTarget(event.target);
  if (link) {
    event.preventDefault();
    event.stopPropagation();
    clearShowTimer();
    clearHideTimer();
    touchOpened = true;
    void openFor(link);
    return;
  }

  if (activeLink && status.value !== "idle") {
    const target = event.target as Node | null;
    if (!panel.value || !panel.value.contains(target)) {
      touchOpened = false;
      dismiss();
    }
  }
}

function onPointerOver(event: PointerEvent) {
  if (event.pointerType === "touch") return;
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
  if (event.pointerType === "touch") return;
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
  // A touch-opened card stays open until an explicit outside tap or Escape, so
  // focus moving between the link and the card must not schedule a hide.
  if (touchOpened) return;
  const link = linkFromTarget(event.target);
  if (!link) return;
  const related = event.relatedTarget as Node | null;
  if (related && panel.value?.contains(related)) return;
  scheduleHide();
}

function onPanelPointerEnter() {
  cancelHide();
}

function onPanelPointerLeave() {
  // A touch-opened card must stay put until the user taps elsewhere or the
  // card itself; pointerleave only drives the desktop hover behaviour.
  if (touchOpened) return;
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
    touchOpened = false;
    status.value = "idle";
    summary.value = null;
    imageLoaded.value = false;
    imageError.value = false;
    faviconOverride.value = "";
    faviconFailed.value = false;
  }
}

/**
 * Keeps the floating panel inside the viewport.
 *
 * `m3e-floating-panel` positions itself with floating-ui's `inline` + `flip`
 * middleware only — it never passes `shift`, so a link near the right edge on
 * a narrow screen lets the panel hang off-screen. Its host is `position:
 * absolute`, so floating-ui writes `left`/`top` as document coordinates that
 * already include the page scroll; clamping them against `innerWidth` /
 * `innerHeight` alone pushed the panel far above the screen whenever the page
 * was scrolled. Add the scroll offset to the viewport box instead. The
 * document-element client size is the visible viewport without scrollbars.
 * `offsetWidth`/`offsetHeight` are layout sizes, unaffected by the open
 * animation's `scaleY`.
 */
function clampPanel() {
  const element = panel.value as HTMLElement | null;
  if (!element || !element.matches?.(":popover-open")) return;
  if (typeof window === "undefined") return;

  const width = element.offsetWidth;
  const height = element.offsetHeight;
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const minLeft = scrollX + VIEWPORT_MARGIN;
  const minTop = scrollY + VIEWPORT_MARGIN;
  const maxLeft = Math.max(
    minLeft,
    scrollX + viewportWidth - width - VIEWPORT_MARGIN,
  );
  const maxTop = Math.max(
    minTop,
    scrollY + viewportHeight - height - VIEWPORT_MARGIN,
  );

  const left = Number.parseFloat(element.style.left);
  if (Number.isFinite(left)) {
    const clamped = Math.min(Math.max(left, minLeft), maxLeft);
    if (clamped !== left) element.style.left = `${clamped}px`;
  }

  const right = Number.parseFloat(element.style.right);
  if (Number.isFinite(right)) {
    const clamped = Math.min(Math.max(right, minLeft), maxLeft);
    if (clamped !== right) element.style.right = `${clamped}px`;
  }

  const top = Number.parseFloat(element.style.top);
  if (Number.isFinite(top)) {
    const clamped = Math.min(Math.max(top, minTop), maxTop);
    if (clamped !== top) element.style.top = `${clamped}px`;
  }
}

function observePanel() {
  panelObserver?.disconnect();
  panelResizeObserver?.disconnect();
  if (!panel.value) return;
  if (typeof MutationObserver !== "undefined") {
    panelObserver = new MutationObserver(() => clampPanel());
    panelObserver.observe(panel.value, {
      attributes: true,
      attributeFilter: ["style"],
    });
  }
  // The summary, image and loading bar change the panel's height after it has
  // been placed; re-clamp whenever its size changes.
  if (typeof ResizeObserver !== "undefined") {
    panelResizeObserver = new ResizeObserver(() => clampPanel());
    panelResizeObserver.observe(panel.value);
  }
}

const siteLabel = computed(
  () => summary.value?.siteName || host.value || url.value,
);

const faviconOverride = ref("");
const faviconFailed = ref(false);

const faviconCandidatesList = computed(() =>
  faviconCandidates(host.value, summary.value?.favicon ?? ""),
);

const faviconSrc = computed(() => {
  if (faviconOverride.value) return faviconOverride.value;
  return faviconCandidatesList.value[0] ?? "";
});

function onFaviconError() {
  const list = faviconCandidatesList.value;
  const index = list.indexOf(faviconSrc.value);
  const next = index >= 0 ? list[index + 1] : undefined;
  if (next) faviconOverride.value = next;
  else faviconFailed.value = true;
}

// The summary arrives asynchronously and may declare a better icon than the
// provisional host guess; restart the chain from the top when that happens.
watch(faviconCandidatesList, () => {
  faviconOverride.value = "";
  faviconFailed.value = false;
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
  document.addEventListener("pointerdown", onPointerDown, { passive: true });
  document.addEventListener("click", onDocumentClick, true);
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);
  document.addEventListener("keydown", onKeydown);
  window.addEventListener("resize", clampPanel);
  observePanel();
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerover", onPointerOver);
  document.removeEventListener("pointerout", onPointerOut);
  document.removeEventListener("pointerdown", onPointerDown);
  document.removeEventListener("click", onDocumentClick, true);
  document.removeEventListener("focusin", onFocusIn);
  document.removeEventListener("focusout", onFocusOut);
  document.removeEventListener("keydown", onKeydown);
  window.removeEventListener("resize", clampPanel);
  panelObserver?.disconnect();
  panelObserver = undefined;
  panelResizeObserver?.disconnect();
  panelResizeObserver = undefined;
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
    @pointerenter="onPanelPointerEnter"
    @pointerleave="onPanelPointerLeave"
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
        <div v-if="!imageLoaded" class="m3e-link-preview__loading-wrap">
          <m3e-loading-indicator
            class="m3e-link-preview__loading"
            variant="contained"
            synchronized
            aria-label="正在加载预览图"
          ></m3e-loading-indicator>
        </div>
      </div>

      <div slot="content" class="m3e-link-preview__body">
        <div class="m3e-link-preview__source">
          <m3e-avatar
            v-if="faviconSrc && !faviconFailed"
            class="m3e-link-preview__favicon"
            aria-hidden="true"
          >
            <img
              :src="faviconSrc"
              alt=""
              width="20"
              height="20"
              loading="lazy"
              decoding="async"
              referrerpolicy="no-referrer"
              @error="onFaviconError"
            />
          </m3e-avatar>
          <span class="m3e-link-preview__site">{{ siteLabel }}</span>
          <span class="m3e-link-preview__url" :title="url">{{ displayUrl }}</span>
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
        <m3e-icon-button
          class="m3e-link-preview__close"
          variant="standard"
          size="small"
          aria-label="关闭链接摘要"
          title="关闭"
          @click="dismiss"
        >
          <m3e-icon name="close"></m3e-icon>
        </m3e-icon-button>
        <m3e-icon-button
          class="m3e-link-preview__jump"
          variant="filled"
          size="small"
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="`前往 ${host || url}`"
          title="前往"
          @click="dismiss"
        >
          <m3e-icon name="arrow_forward"></m3e-icon>
        </m3e-icon-button>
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
  /* One radius for the card, the media frame, the image and the indicator. */
  --m3e-link-preview-shape: var(--md-sys-shape-corner-large);
  --m3e-card-shape: var(--m3e-link-preview-shape);
  /* The card controls its own spacing; the preview card lays out its slots
     with explicit Material measurement tokens below. */
  --m3e-card-padding: 0;
}

.m3e-link-preview__media[slot="header"] {
  position: relative;
  aspect-ratio: 1.91 / 1;
  inline-size: 100%;
  display: block;
  overflow: hidden;
  border-radius: var(--m3e-link-preview-shape);
  background: var(--md-sys-color-surface-container-high);
}

.m3e-link-preview__image {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  border-radius: var(--m3e-link-preview-shape);
}

.m3e-link-preview__loading-wrap {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.m3e-link-preview__loading {
  --m3e-loading-indicator-container-size: 44px;
  --m3e-loading-indicator-container-shape: var(--m3e-link-preview-shape);
  --m3e-loading-indicator-contained-container-color: var(
    --md-sys-color-surface-container-highest
  );
  --m3e-loading-indicator-contained-active-indicator-color: var(
    --md-sys-color-primary
  );
}

.m3e-link-preview__body[slot="content"] {
  display: flex;
  flex-direction: column;
  gap: var(--md-sys-measurement-space75);
  padding: var(--md-sys-measurement-space150) var(--md-sys-measurement-space200)
    var(--md-sys-measurement-space100);
}

.m3e-link-preview__source {
  display: flex;
  align-items: center;
  gap: var(--md-sys-measurement-space75);
  min-inline-size: 0;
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
  flex: 0 1 auto;
  min-inline-size: 0;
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

.m3e-link-preview__actions[slot="actions"] {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--md-sys-measurement-space100);
  inline-size: 100%;
  padding: var(--md-sys-measurement-space75) var(--md-sys-measurement-space200)
    var(--md-sys-measurement-space150);
}

.m3e-link-preview__close {
  flex: none;
}

/* The URL sits after the site label, on the same line as the favicon and
   title block; it truncates before the label does. */
.m3e-link-preview__url {
  min-inline-size: 0;
  flex: 0 1 auto;
  overflow: hidden;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-small-font-size);
  line-height: var(--md-sys-typescale-label-small-line-height);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m3e-link-preview__url::before {
  margin-inline-end: var(--md-sys-measurement-space75);
  color: var(--md-sys-color-outline);
  content: "·";
}

.m3e-link-preview__jump {
  flex: none;
}
</style>
