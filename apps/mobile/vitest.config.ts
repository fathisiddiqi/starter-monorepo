import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
      "expo-sqlite/kv-store": new URL(
        "./src/test/mocks/expo-sqlite-kv-store.ts",
        import.meta.url,
      ).pathname,
      "expo-sqlite": new URL("./src/test/mocks/expo-sqlite.ts", import.meta.url)
        .pathname,
      "react-native": new URL("./src/test/mocks/react-native.ts", import.meta.url)
        .pathname,
    },
  },
  test: {
    alias: {
      "expo-sqlite/kv-store": new URL(
        "./src/test/mocks/expo-sqlite-kv-store.ts",
        import.meta.url,
      ).pathname,
      "expo-sqlite": new URL("./src/test/mocks/expo-sqlite.ts", import.meta.url)
        .pathname,
    },
    environment: "node",
    globals: true,
    setupFiles: ["./src/test/test-setup.ts"],
  },
});
