import { M3E_THEME_ID, m3eTheme } from "../config/material-theme";

/**
 * Dev-only safety net: VitePress `transformHtml` runs for build output, not the
 * dev HTML shell. Create the same body-level provider before the Vue app mounts
 * if it is missing, so `pnpm dev` uses the real runtime palette too.
 */
export function ensureM3ETheme() {
  if (typeof document === "undefined") return null;

  let provider = document.getElementById(M3E_THEME_ID);
  if (provider) return provider;

  provider = document.createElement("m3e-theme");
  provider.id = M3E_THEME_ID;
  provider.setAttribute("color", m3eTheme.color);
  provider.setAttribute("variant", m3eTheme.variant);
  provider.setAttribute("contrast", m3eTheme.contrast);
  provider.setAttribute("motion", m3eTheme.motion);
  provider.setAttribute(
    "scheme",
    document.documentElement.classList.contains("dark") ? "dark" : "light",
  );
  provider.setAttribute("strong-focus", "");

  const app = document.getElementById("app");
  document.body.insertBefore(provider, app ?? document.body.firstChild);
  if (app) provider.appendChild(app);

  return provider;
}
