import { createHash } from "node:crypto";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import type { Context } from "hono";
import { cors } from "hono/cors";
import * as schema from "@/db/schema/shared/pg";
import { appFactory } from "@/lib/app-factory";
import { createDbClient } from "@/lib/db";
import {
  BadRequestError,
  TooManyRequestsError,
  UnauthorizedError,
} from "@/lib/error";
import { createLogger } from "@/lib/logger";
import type { HttpContext } from "@/types";
import { authenticateSessionService } from "../auth/service";
import { getUserTenantService } from "../tenants/service";

const pinoLogger = createLogger();

export const loggerMiddleware = appFactory.createMiddleware(async (c, next) => {
  c.set("logger", pinoLogger.child({ requestId: c.var.requestId }));
  await next();
});

// Browsers may call the API only from the web app. Local web dev may run on
// any port, so development allows every origin.
export const corsMiddleware = cors({
  origin: (origin, c) =>
    c.env.APP_ENV === "development" || origin === c.env.FRONTEND_URL
      ? origin
      : null,
});

export const dbMiddleware = appFactory.createMiddleware(async (c, next) => {
  const client = createDbClient(
    c.env.POSTGRES_DATABASE_MAIN_URL.connectionString,
  );
  c.set("db", drizzlePg(client, { schema }));

  try {
    await next();
  } finally {
    // Closing lets queries still running finish; the response does not wait.
    const closing = client.end().catch((err) => {
      c.var.logger.warn({ err }, "Failed to close database client");
    });
    try {
      c.executionCtx.waitUntil(closing);
    } catch {
      // No execution context outside the Workers runtime, as in tests.
    }
  }
});

const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");

// The bucket for the client's address. One IPv6 subscriber usually holds a
// whole /64, so it is counted as one address. Requests without the header
// share one "unknown" bucket instead of escaping the limit.
export const clientIpKey = (ip: string | undefined) => {
  if (!ip) return "unknown";
  if (!ip.includes(":")) return ip;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return mapped[1];

  // A dotted tail (as in 64:ff9b::1.2.3.4) stands for two groups.
  const groups = (part: string | undefined) =>
    part
      ? part
          .split(":")
          .flatMap((group) => (group.includes(".") ? ["0", "0"] : [group]))
      : [];
  const [head, tail] = ip.toLowerCase().split("::");
  const left = groups(head);
  const right = groups(tail);
  const zeros = Array(Math.max(0, 8 - left.length - right.length)).fill("0");
  const prefix = [...left, ...zeros, ...right]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""));
  return `${prefix.join(":")}::/64`;
};

// Signed-in users are counted per session, so people sharing one carrier IP
// do not use up each other's quota. Everyone else is counted per IP.
export const rateLimitMiddleware = appFactory.createMiddleware(
  async (c, next) => {
    const limiter = c.env.API_RATE_LIMITER;
    if (!limiter) {
      await next();
      return;
    }

    const [scheme, token] = c.req.header("Authorization")?.split(" ") ?? [];
    const ipKey = `ip:${clientIpKey(c.req.header("CF-Connecting-IP"))}`;
    const key =
      scheme === "Bearer" && token ? `session:${sha256(token)}` : ipKey;

    const { success } = await limiter.limit({ key });
    if (!success) {
      throw new TooManyRequestsError(
        "Terlalu banyak permintaan. Coba lagi sebentar lagi",
      );
    }

    await next();
  },
);

const authenticateRequest = async (c: Context<HttpContext>) => {
  const authHeader = c.req.header("Authorization");
  const [scheme, headerToken] = authHeader?.split(" ") ?? [];
  // Only the header: a session token in a URL ends up in logs.
  const token = scheme === "Bearer" && headerToken ? headerToken : undefined;

  if (!token) {
    throw new UnauthorizedError("Unauthorized");
  }

  const { session, user } = await authenticateSessionService(c.var.db, token);

  c.set("session", session);
  c.set("user", user);
  return user;
};

// Every signed-in route goes behind this. The starter verifies no emails, so
// there is no separate verified check; a production app adds one here.
export const authMiddleware = appFactory.createMiddleware(async (c, next) => {
  await authenticateRequest(c);
  await next();
});

// Resolves the tenant from the session, never from client input.
export const tenantMiddleware = appFactory.createMiddleware(async (c, next) => {
  const user = c.var.user;
  if (!user) {
    throw new UnauthorizedError("Unauthorized");
  }

  // Read on every request, so a removed user loses access at once.
  const current = await getUserTenantService(c.var.db, user.id);
  if (!current) {
    throw new BadRequestError("Workspace belum dibuat");
  }

  c.set("tenant", current.tenant);
  await next();
});
