export type M3EThemeVariant =
  | "monochrome"
  | "neutral"
  | "tonal-spot"
  | "vibrant"
  | "expressive"
  | "fidelity"
  | "rainbow"
  | "fruit-salad"
  | "content";

export type M3EContrast = "standard" | "medium" | "high";

export const M3E_THEME_ID = "app-theme";

/**
 * The single source of truth for the Material colour scheme.
 * The build uses it to pre-compute first-paint fallback roles; m3e-theme uses
 * the same values at runtime to derive every --md-sys-color-* role.
 */
export const m3eTheme = {
  color: "#6750A4",
  variant: "tonal-spot" as M3EThemeVariant,
  contrast: "standard" as M3EContrast,
  motion: "expressive" as const,
} as const;
