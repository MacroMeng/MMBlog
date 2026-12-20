import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vitepress";

/**
 * Shared 0–100 reading-progress state.
 *
 * Both the top progress bar and the back-to-top ring read from the same
 * module-level refs, so a single scroll measurement drives both. A single
 * rAF loop eases toward the scroll target; `prefers-reduced-motion` snaps.
 */
const progress = ref(0);
const visible = ref(false);
/** True while the user is actively scrolling; goes false after a short idle. */
const scrolling = ref(false);
let target = 0;
let displayed = 0;
let frame: number | undefined;
let consumers = 0;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
const SCROLL_IDLE_MS = 420;
let stopRouteWatch: (() => void) | undefined;
let route: ReturnType<typeof useRoute> | undefined;

function readTarget(): number {
  const root = document.documentElement;
  const max = Math.max(0, root.scrollHeight - window.innerHeight);
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) * 100 : 0;
}

function snapTo(value: number) {
  target = value;
  displayed = value;
  progress.value = Math.round(value * 10) / 10;
  visible.value = window.scrollY > 320;
}

function tick() {
  const delta = target - displayed;
  if (Math.abs(delta) < 0.05) {
    snapTo(target);
    frame = undefined;
    return;
  }
  // Ease toward the scroll target so the indicator glides instead of stepping
  // with every scroll event.
  displayed += delta * 0.18;
  progress.value = Math.round(displayed * 10) / 10;
  visible.value = window.scrollY > 320;
  frame = window.requestAnimationFrame(tick);
}

function markScrolling() {
  scrolling.value = true;
  if (idleTimer !== undefined) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    scrolling.value = false;
    idleTimer = undefined;
  }, SCROLL_IDLE_MS);
}

function scheduleMeasure() {
  markScrolling();
  target = readTarget();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    snapTo(target);
    return;
  }
  if (frame === undefined) frame = window.requestAnimationFrame(tick);
}

function install() {
  if (typeof window === "undefined") return;
  consumers += 1;
  if (consumers > 1) return;
  snapTo(readTarget());
  window.addEventListener("scroll", scheduleMeasure, { passive: true });
  window.addEventListener("resize", scheduleMeasure);

  // Re-measure after client-side navigation; the page height changes before
  // the new content settles.
  if (route) {
    stopRouteWatch = watch(
      () => route.path,
      async () => {
        await nextTick();
        scheduleMeasure();
      },
    );
  }
}

function uninstall() {
  if (consumers === 0) return;
  consumers -= 1;
  if (consumers > 0) return;
  stopRouteWatch?.();
  stopRouteWatch = undefined;
  if (frame !== undefined) window.cancelAnimationFrame(frame);
  frame = undefined;
  if (idleTimer !== undefined) clearTimeout(idleTimer);
  idleTimer = undefined;
  scrolling.value = false;
  window.removeEventListener("scroll", scheduleMeasure);
  window.removeEventListener("resize", scheduleMeasure);
}

/**
 * Installs the shared progress listeners on mount and tears them down on
 * unmount. Multiple components can call it; only the first call wires up the
 * window listeners, and the last unmount removes them.
 */
export function useReadingProgress() {
  if (!route) route = useRoute();
  onMounted(install);
  onBeforeUnmount(uninstall);

  return { progress, visible, scrolling };
}
