/**
 * Smooth page scrolling (html { scroll-behavior: smooth }) makes VitePress's
 * outline scroll spy light up every heading the viewport passes on the way to
 * the destination. While a smooth anchor glide is in flight this pins the
 * outline to the heading the reader clicked; once the scroll settles, the spy
 * takes over again as usual.
 *
 * The spy's own `.active` classes are never touched here, so its internal
 * state stays in sync. The lock only adds a class to the outline and to the
 * destination link, and the CSS in theme.css paints those over `.active`.
 */

const OUTLINE_SELECTOR = ".VPDocAsideOutline";
const LOCK_CLASS = "m3e-outline--locked";
const TARGET_CLASS = "m3e-outline-link--target";
const TARGET_TOP = "--m3e-outline-target-top";
/** How long the page must stay still before the lock is released. */
const SETTLE_MS = 140;
/** Safety valve so a stalled animation can never leave the outline locked. */
const MAX_LOCK_MS = 2600;

function decodeHash(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function installOutlineScrollLock() {
  if (typeof document === "undefined") return;

  let hash: string | null = null;
  let lockStarted = 0;
  let frame = 0;
  let lastY = 0;
  let lastMovement = 0;
  let sawMovement = false;

  function findLink(outline: Element, targetHash: string) {
    const wanted = decodeHash(targetHash);
    for (const link of outline.querySelectorAll<HTMLAnchorElement>(
      ".outline-link",
    )) {
      const href = link.getAttribute("href") ?? "";
      if (decodeHash(href) === wanted) return link;
    }
    return null;
  }

  function paint(): boolean {
    if (!hash) return false;
    const outline = document.querySelector<HTMLElement>(OUTLINE_SELECTOR);
    if (!outline) return false;
    const link = findLink(outline, hash);
    if (!link) return false;

    const marker = outline.querySelector<HTMLElement>(".outline-marker");
    if (marker) {
      const offsetParent = link.offsetParent as HTMLElement | null;
      // Same position VitePress's own activateLink() writes, but carried on a
      // custom property so the spy's inline style cannot override it.
      outline.style.setProperty(
        TARGET_TOP,
        `${
          (link as HTMLElement).offsetTop +
          (offsetParent?.offsetTop ?? 0) +
          (link.clientHeight - marker.offsetHeight) / 2
        }px`,
      );
    }
    outline.classList.add(LOCK_CLASS);
    for (const other of outline.querySelectorAll(`.${TARGET_CLASS}`)) {
      if (other !== link) other.classList.remove(TARGET_CLASS);
    }
    link.classList.add(TARGET_CLASS);
    return true;
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    const wasLocked = hash !== null;
    hash = null;
    const outline = document.querySelector<HTMLElement>(OUTLINE_SELECTOR);
    if (!outline || !wasLocked) return;
    outline.classList.remove(LOCK_CLASS);
    outline.style.removeProperty(TARGET_TOP);
    for (const other of outline.querySelectorAll(`.${TARGET_CLASS}`)) {
      other.classList.remove(TARGET_CLASS);
    }
  }

  function tick() {
    frame = 0;
    if (!hash) return;
    const now = performance.now();
    const painted = paint();
    const y = window.scrollY;
    if (y !== lastY) {
      lastY = y;
      lastMovement = now;
      sawMovement = true;
    }
    if (now - lockStarted > MAX_LOCK_MS) return stop();
    if (!painted && now - lockStarted > 400) return stop();
    if (sawMovement && now - lastMovement > SETTLE_MS) return stop();
    if (!sawMovement && now - lockStarted > 300) return stop();
    frame = requestAnimationFrame(tick);
  }

  function lockTo(targetHash: string) {
    if (!targetHash || targetHash === "#") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    hash = targetHash;
    lockStarted = performance.now();
    lastY = window.scrollY;
    lastMovement = lockStarted;
    sawMovement = false;
    paint();
    if (!frame) frame = requestAnimationFrame(tick);
  }

  document.addEventListener(
    "click",
    (event) => {
      if (!(event instanceof MouseEvent) || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>('a[href*="#"]');
      if (!anchor || anchor.target === "_blank") return;
      if (
        anchor.closest(
          ".VPLocalSearchBox, .VPFlyout, .VPLocalNavOutlineDropdown",
        )
      )
        return;
      const href = anchor.getAttribute("href");
      if (!href) return;
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // Only in-page anchors glide the current document; other links navigate.
      if (
        url.pathname !== window.location.pathname ||
        url.search !== window.location.search
      )
        return;
      if (!url.hash || url.hash === "#") return;
      lockTo(url.hash);
    },
    true,
  );

  // A wheel, touch, pointer (scrollbar drag) or key scroll is the reader taking
  // over; hand the outline straight back to the scroll spy. A click on another
  // outline link still re-locks in the capture click handler above.
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    window.addEventListener(type, () => stop(), {
      capture: true,
      passive: true,
    });
  }
}
