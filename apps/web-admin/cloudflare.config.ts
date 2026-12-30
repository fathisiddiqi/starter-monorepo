import { bindings, defineConfig, defineWorker } from "cf/config";

const workerNames: Record<string, string> = {
  development: "starter-web-admin-dev",
  staging: "starter-web-admin-staging",
  production: "starter-web-admin",
};

const workerName = (mode: string | undefined) => {
  const name = mode ? workerNames[mode] : undefined;
  if (!name) {
    throw new Error(
      `Unknown Cloudflare mode "${mode}": use one of ${Object.keys(workerNames).join(", ")}`,
    );
  }
  return name;
};

export default defineConfig(({ mode }) => ({
  worker: defineWorker({
    name: workerName(mode),
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-08",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: { ASSETS: bindings.assets() },
  }),
}));
