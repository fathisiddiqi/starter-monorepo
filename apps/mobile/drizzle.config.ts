import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema/sqlite/index.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: { url: "file:./starter.db" },
});
