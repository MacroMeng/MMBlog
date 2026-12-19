import type { ShapeName } from "@m3e/web/shape";

export type ButtonVariant = "filled" | "tonal" | "outlined" | "text";
export type ButtonSize = "small" | "medium" | "large";
export type StatTone = "primary" | "tertiary" | "surface";
export type M3EShapeName = ShapeName;

export interface SocialLinkConfig {
  label: string;
  href: string;
  /** Material Symbols name, used by the about page and footer. */
  icon: string;
  /** Optional handle shown on the about page. */
  handle?: string;
  /** Optional Simple Icons name used by the VitePress navbar. */
  navIcon?: string;
  /** M3E shape for the compact footer button; random when omitted. */
  shape?: M3EShapeName;
}

export interface AuthorConfig {
  name: string;
  url?: string;
  email?: string;
}

export interface ProfileConfig {
  name: string;
  handle: string;
  role: string;
  avatar: string;
  bio: string;
  location?: string;
  skills: string[];
  cta: {
    label: string;
    href: string;
  };
}

export interface ButtonConfig {
  label: string;
  href: string;
  icon?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export interface HomeStatConfig {
  icon: string;
  /** Supports the `{postCount}` placeholder. */
  value: string;
  label: string;
  tone?: StatTone;
  /** When set, the stat becomes a link while keeping the same shape treatment. */
  href?: string;
  /** M3E shape used as the card's expressive background. */
  shape?: M3EShapeName;
}

export interface HomeConfig {
  hero: {
    eyebrowIcon: string;
    eyebrow: string;
    titleLead: string;
    titleAccent: string;
    titleTail: string;
    description: string;
    actions: ButtonConfig[];
    asideLabel: string;
    stats: HomeStatConfig[];
  };
  latest: {
    eyebrow: string;
    title: string;
    limit: number;
    action: ButtonConfig;
    empty: string;
  };
  about: {
    eyebrow: string;
    title: string;
    body: string;
    action: ButtonConfig;
  };
}

export interface FooterLinkConfig {
  label: string;
  href: string;
}

export interface FooterConfig {
  since: number;
  icp?: string;
  links: FooterLinkConfig[];
  socialsLabel: string;
  builtWith: string;
  copyrightSuffix: string;
}

export interface OneLinerQuote {
  text: string;
  from: string;
  fromWho?: string;
}

export interface OneLinerConfig {
  source: string;
  label: string;
  offlineLabel: string;
  refreshLabel: string;
  loadingLabel: string;
  fallback: OneLinerQuote;
}

export type GiscusMapping =
  | "pathname"
  | "url"
  | "title"
  | "og:title"
  | "specific"
  | "number";

export interface GiscusConfig {
  /** GitHub repository that hosts the Discussions, e.g. `owner/repo`. */
  repo: string;
  /** Repository id from the GitHub GraphQL API. */
  repoId: string;
  /** Discussion category name, e.g. `Announcements`. */
  category: string;
  /** Discussion category id from the GitHub GraphQL API. */
  categoryId: string;
  /** How the embedding page maps to a Discussion. */
  mapping: GiscusMapping;
  /** URL of the generated Giscus theme CSS, served from the site root. */
  themeUrl: string;
}

export interface M3EConfig {
  authors: Record<string, AuthorConfig | string>;
  profile: ProfileConfig;
  socials: SocialLinkConfig[];
  home: HomeConfig;
  footer: FooterConfig;
  oneLiner: OneLinerConfig;
  giscus: GiscusConfig;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly (infer U)[]
    ? U[]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};
