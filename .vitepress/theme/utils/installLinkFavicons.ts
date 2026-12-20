/**
 * Inline favicon fallback chain.
 *
 * `link-decorator.ts` renders each external link with the first favicon
 * candidate (the page's declared icon, else `<origin>/favicon.ico`) and stores
 * the remaining candidates in `data-favicon-fallbacks`. A resource error is
 * caught at the document level (image errors do not bubble) and the next
 * candidate is tried; when every candidate fails the avatar is hidden instead
 * of leaving a broken-image box in the sentence.
 */

const FAILED_CLASS = "m3e-link__favicon--failed";

function fail(img: HTMLImageElement) {
  img.dataset.faviconFailed = "true";
  img.hidden = true;
  img.removeAttribute("src");
  img.closest(".m3e-link__favicon")?.classList.add(FAILED_CLASS);
}

/** Only inline link decorations are handled here; the preview card has its
 * own Vue-side fallback chain and must not be hidden by this listener. */
function isInlineLinkFavicon(img: HTMLImageElement): boolean {
  return Boolean(img.closest("a.m3e-link--external"));
}

function handleError(event: Event) {
  const img = event.target;
  if (!(img instanceof HTMLImageElement)) return;
  if (!isInlineLinkFavicon(img)) return;
  if (img.dataset.faviconFailed === "true") return;

  const remaining = (img.dataset.faviconFallbacks ?? "")
    .split("|")
    .map((value) => value.trim())
    .filter(Boolean);
  const next = remaining.shift();
  if (!next) {
    fail(img);
    return;
  }
  img.dataset.faviconFallbacks = remaining.join("|");
  img.src = next;
}

function checkExisting() {
  for (const img of document.querySelectorAll<HTMLImageElement>(
    "a.m3e-link--external .m3e-link__favicon img",
  )) {
    if (img.dataset.faviconFailed === "true") continue;
    if (img.complete && img.naturalWidth === 0) handleError({ target: img } as Event);
  }
}

export function installLinkFavicons() {
  if (typeof document === "undefined") return;
  document.addEventListener("error", handleError, true);
  checkExisting();
  // The blog plugin rewrites card markup on view changes; re-check after the
  // DOM settles so lazy images that failed immediately are still advanced.
  window.addEventListener("load", checkExisting);
}
