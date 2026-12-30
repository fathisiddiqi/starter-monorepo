/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_BLOG_URL?: string;
  readonly PUBLIC_WEB_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
