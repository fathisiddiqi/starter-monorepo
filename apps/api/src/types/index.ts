import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type { Logger } from "pino";
import type { SessionRow, UserRow } from "@/api/auth/schema";
import type { TenantRow } from "@/api/tenants/schema";
import type * as schema from "@/db/schema/shared/pg";

export type Bindings = {
  POSTGRES_DATABASE_MAIN_URL: Hyperdrive;
  APP_ENV: string;
  JWT_SECRET: string;
  FRONTEND_URL: string;
  // Unbound where no limit is wanted, such as in specs.
  API_RATE_LIMITER?: RateLimit;
};

export type Variables = {
  requestId: string;
  logger: Logger;
  db: DatabaseContext;
  user?: UserRow;
  session?: SessionRow;
  tenant?: TenantRow;
};

export type HttpContext = {
  Bindings: Bindings;
  Variables: Variables;
};

export type DatabaseContext = PostgresJsDatabase<typeof schema>;
