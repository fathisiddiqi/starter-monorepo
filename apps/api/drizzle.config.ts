import type { Config } from "drizzle-kit";

export default {
  dialect: "postgresql",
  schema: "./src/db/schema/shared/pg/index.ts",
  out: "./src/db/generated-pg",
  dbCredentials: {
    url: process.env.POSTGRES_DATABASE_MAIN_URL!,
  },
} satisfies Config;
