<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";

/**
 * Adds M3E spring animations to the blog plugin's generated filter panel:
 *
 * - a sliding "selected mask" that glides behind the active category tab,
 * - an animated open/close for the date drop-down (`<details>`).
 *
 * The plugin owns the DOM and rewrites it on every view change, so the
 * enhancer watches the document and (re)applies itself whenever a browse
 * panel appears or changes. Reduced-motion is respected by the CSS.
 */

const observers = new Map<Element, MutationObserver>();

function syncTabMask(tabs: HTMLElement) {
  const chips = tabs.querySelector<HTMLElement>(".vp-blog-facet__chips");
  const mask = tabs.querySelector<HTMLElement>(".m3e-blog-tab-mask");
  if (!chips || !mask) return;

  const active = [...chips.querySelectorAll<HTMLElement>("a.is-active")].at(-1);
  if (!active) {
    mask.style.opacity = "0";
    return;
  }

  const rowRect = chips.getBoundingClientRect();
  const rect = active.getBoundingClientRect();
  if (rowRect.width === 0 || rect.width === 0) {
    mask.style.opacity = "0";
    return;
  }

  mask.style.opacity = "1";
  mask.style.inlineSize = `${rect.width}px`;
  mask.style.blockSize = `${rect.height}px`;
  mask.style.insetInlineStart = `${rect.left - rowRect.left}px`;
}

function syncMenus(browse: HTMLElement) {
  for (const menu of browse.querySelectorAll<HTMLDetailsElement>(
    "details.vp-blog-menu",
  )) {
    const panel = menu.querySelector<HTMLElement>(".vp-blog-menu__panel");
    if (!panel) continue;
    panel.classList.toggle("m3e-is-open", menu.open);
  }
}

/**
 * `<details>` flips its `open` attribute natively, and some browsers toggle it
 * without a `class` mutation. Listen for `toggle` directly so the panel always
 * gets the class that makes it visible.
 */
function onMenuToggle(event: Event) {
  const menu = event.currentTarget as HTMLDetailsElement | null;
  if (!menu) return;
  const panel = menu.querySelector<HTMLElement>(".vp-blog-menu__panel");
  if (!panel) return;
  panel.classList.toggle("m3e-is-open", menu.open);
}

function enhanceBrowse(browse: HTMLElement) {
  if (observers.has(browse)) return;

  const tabs = browse.querySelector<HTMLElement>(".vp-blog-tabs");
  if (tabs && !tabs.querySelector(".m3e-blog-tab-mask")) {
    const mask = document.createElement("span");
    mask.className = "m3e-blog-tab-mask";
    mask.setAttribute("aria-hidden", "true");
    tabs.append(mask);
  }

  syncTabMask(tabs as HTMLElement);
  syncMenus(browse);

  for (const menu of browse.querySelectorAll<HTMLDetailsElement>(
    "details.vp-blog-menu",
  )) {
    menu.addEventListener("toggle", onMenuToggle);
  }

  const observer = new MutationObserver(() => {
    if (tabs) syncTabMask(tabs);
    syncMenus(browse);
  });
  observer.observe(browse, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "open"],
  });
  observers.set(browse, observer);
}

onMounted(() => {
  if (typeof document === "undefined") return;

  for (const browse of document.querySelectorAll<HTMLElement>(
    ".vp-blog-browse",
  )) {
    enhanceBrowse(browse);
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches?.(".vp-blog-browse")) enhanceBrowse(node);
        node
          .querySelectorAll?.<HTMLElement>(".vp-blog-browse")
          .forEach((browse) => enhanceBrowse(browse));
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  observers.set(document.body, observer);
});

onBeforeUnmount(() => {
  for (const observer of observers.values()) observer.disconnect();
  observers.clear();
});
</script>

<template>
  <span class="m3e-blog-browse-animations-host" aria-hidden="true"></span>
</template>

<style scoped>
.m3e-blog-browse-animations-host {
  display: none;
}
</style>
