const trimSlash = (url: string) => url.replace(/\/$/, "");

// The blog's own origin. Canonical URLs and links between posts use it.
export const BLOG_URL = trimSlash(
  import.meta.env.PUBLIC_BLOG_URL ?? "http://localhost:9002",
);

// The main site (apps/web).
export const WEB_URL = trimSlash(
  import.meta.env.PUBLIC_WEB_URL ?? "http://localhost:9000",
);
