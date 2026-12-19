import type { ShapeName } from "@m3e/web/shape";

/** All built-in names from the Material Shape library shipped with @m3e/web. */
export const M3E_SHAPE_NAMES = [
  "4-leaf-clover",
  "4-sided-cookie",
  "6-sided-cookie",
  "7-sided-cookie",
  "8-leaf-clover",
  "9-sided-cookie",
  "12-sided-cookie",
  "arch",
  "arrow",
  "boom",
  "bun",
  "burst",
  "circle",
  "diamond",
  "fan",
  "flower",
  "gem",
  "ghost-ish",
  "heart",
  "hexagon",
  "oval",
  "pentagon",
  "pill",
  "pixel-circle",
  "pixel-triangle",
  "puffy",
  "puffy-diamond",
  "semicircle",
  "slanted",
  "soft-boom",
  "soft-burst",
  "square",
  "sunny",
  "triangle",
  "very-sunny",
] as const satisfies readonly ShapeName[];

/** Deterministic fallback shapes for stat cards that do not set `shape`. */
export const DEFAULT_STAT_SHAPES = ["sunny", "arch", "bun"] as const;

/**
 * Pick a random built-in M3E shape, avoiding names already used in the current
 * row so the footer buttons look varied. Client-only: callers randomise in
 * onMounted to keep the prerendered HTML hydration-safe.
 */
export function randomShapeName(used: Iterable<ShapeName> = []): ShapeName {
  const taken = new Set(used);
  const available = M3E_SHAPE_NAMES.filter((name) => !taken.has(name));
  const pool = available.length ? available : M3E_SHAPE_NAMES;
  const index = Math.floor(Math.random() * pool.length);
  return pool[index] ?? "circle";
}
