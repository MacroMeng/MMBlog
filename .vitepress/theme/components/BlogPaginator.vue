<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";
import { useRouter } from "vitepress";

/**
 * The blog plugin renders a plain `<nav class="vp-blog-pagination">` and fills
 * it with numbered links whenever the filtered view changes. This component
 * upgrades that slot to the M3E `m3e-paginator` so the pagination keeps the
 * component library's look, accessibility and motion.
 *
 * The plugin rewrites the slot on every view change, so a `MutationObserver`
 * re-reads the links and updates the paginator. The first/previous/next/last
 * buttons navigate through the same URLs the plugin would have used, preserving
 * any active category / tag / date filters.
 */

interface PageLink {
  number: number;
  href: string;
}

const router = useRouter();
const observers = new Map<Element, MutationObserver>();

function readPages(container: HTMLElement): PageLink[] {
  const anchors = [
    ...container.querySelectorAll<HTMLAnchorElement>(
      "a.vp-blog-pagination__page",
    ),
  ]
    .map((anchor) => ({
      number: Number.parseInt(anchor.textContent?.trim() ?? "", 10),
      href: anchor.href,
    }))
    .filter((page): page is PageLink => Number.isFinite(page.number));

  return anchors.sort((a, b) => a.number - b.number);
}

function currentPage(container: HTMLElement): number {
  const current = container.querySelector<HTMLElement>(
    ".vp-blog-pagination__page.is-current",
  );
  const parsed = Number.parseInt(current?.textContent?.trim() ?? "", 10);
  if (Number.isFinite(parsed)) return parsed;

  const match = /[?&]page=(\d+)/.exec(
    container.closest("[data-vp-blog]")?.getAttribute("href") ?? "",
  );
  return match ? Number.parseInt(match[1], 10) : 1;
}

function pageSizeOf(blog: HTMLElement): number {
  const parsed = Number.parseInt(blog.dataset.pageSize ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
}

function upgradePagination(container: HTMLElement) {
  let existing = container.querySelector<HTMLElement>("m3e-paginator");
  const observer = observers.get(container);
  if (existing && observer) return;

  const blog = container.closest<HTMLElement>("[data-vp-blog]");
  const pages = readPages(container);
  const page = currentPage(container);
  const pageSize = blog ? pageSizeOf(blog) : 10;

  if (pages.length < 2 || container.hidden) {
    existing?.remove();
    return;
  }

  if (!existing) {
    const paginator = document.createElement("m3e-paginator");
    paginator.setAttribute("aria-label", "分页");
    paginator.setAttribute("hide-page-size", "");
    paginator.setAttribute("show-first-last-buttons", "");
    paginator.setAttribute("previous-page-label", "上一页");
    paginator.setAttribute("next-page-label", "下一页");
    paginator.setAttribute("first-page-label", "第一页");
    paginator.setAttribute("last-page-label", "最后一页");
    container.replaceChildren(paginator);
    existing = paginator;
  }

  const length = pages.length * pageSize;
  const hrefByPage = new Map(pages.map((link) => [link.number, link.href]));

  const apply = () => {
    const livePage = currentPage(container);
    existing!.setAttribute("length", String(length));
    existing!.setAttribute("page-size", String(pageSize));
    existing!.setAttribute("page-index", String(Math.max(0, livePage - 1)));
  };
  apply();

  existing.addEventListener("page", (event) => {
    const detail = (event as CustomEvent<{ pageIndex: number }>).detail;
    const target = Number.isFinite(detail.pageIndex) ? detail.pageIndex + 1 : 1;
    const href =
      hrefByPage.get(target) ??
      `${container.closest("[data-vp-blog]")?.getAttribute("href") ?? "/blog/"}?page=${target}`;
    void router.go(href);
  });
}

function observe(container: HTMLElement) {
  if (observers.has(container)) return;
  upgradePagination(container);
  const observer = new MutationObserver(() => {
    const live = container.querySelector("m3e-paginator");
    if (!live) {
      observers.delete(container);
      observer.disconnect();
      upgradePagination(container);
      return;
    }
    upgradePagination(container);
  });
  observer.observe(container, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  observers.set(container, observer);
}

onMounted(() => {
  if (typeof document === "undefined") return;
  for (const container of document.querySelectorAll<HTMLElement>(
    ".vp-blog-pagination",
  )) {
    observe(container);
  }

  // The plugin can fill pagination after the theme mounts (it runs in
  // `useBlog()`), and can re-create it on route changes. Watch the document so
  // newly added blog pagination slots are upgraded too.
  const documentObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches?.(".vp-blog-pagination")) observe(node);
        node
          .querySelectorAll?.<HTMLElement>(".vp-blog-pagination")
          .forEach((container) => observe(container));
      }
    }
  });
  documentObserver.observe(document.body, { childList: true, subtree: true });
  observers.set(document.body, documentObserver);
});

onBeforeUnmount(() => {
  for (const observer of observers.values()) observer.disconnect();
  observers.clear();
});
</script>

<template>
  <span class="m3e-blog-paginator-host" aria-hidden="true"></span>
</template>

<style scoped>
.m3e-blog-paginator-host {
  display: none;
}
</style>
