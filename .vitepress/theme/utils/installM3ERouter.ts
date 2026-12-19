interface RouterLike {
  go(href: string): unknown;
}

/**
 * Only interactive M3E hosts qualify. The whole app lives inside <m3e-theme>,
 * so treating every M3E ancestor as a link host would hijack VitePress and
 * blog-plugin anchor clicks (already handled by the VitePress router).
 */
const linkHosts = new Set([
  "M3E-BUTTON",
  "M3E-ICON-BUTTON",
  "M3E-CARD",
  "M3E-NAV-ITEM",
  "M3E-ASSIST-CHIP",
]);

/**
 * m3e link buttons create a synthetic anchor click. Intercept same-origin
 * navigations before m3e's async click handler resumes and hand them to the
 * VitePress router instead, keeping SPA navigation on primary links.
 */
export function installM3ERouter(router: RouterLike | undefined) {
  if (typeof document === "undefined" || !router) return;

  document.addEventListener(
    "click",
    (event) => {
      if (
        !(event instanceof MouseEvent) ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const path = event.composedPath();
      const host = path.find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement && linkHosts.has(node.tagName),
      );
      const link = path.find(
        (node): node is HTMLAnchorElement =>
          node instanceof HTMLAnchorElement && !!node.getAttribute("href"),
      );
      if (!host || !link) return;
      if (
        (link.target && link.target !== "_self") ||
        link.hasAttribute("download")
      )
        return;

      const raw = link.getAttribute("href");
      if (!raw || raw.startsWith("#")) return;

      let url: URL;
      try {
        url = new URL(raw, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      // Let the browser download non-HTML static assets such as /blog/feed.xml.
      if (/\.[a-z0-9]+$/i.test(url.pathname) && !/\.html?$/i.test(url.pathname))
        return;

      event.preventDefault();
      void router.go(url.pathname + url.search + url.hash);
    },
    true,
  );
}
