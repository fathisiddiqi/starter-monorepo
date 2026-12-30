import { DrizzleQueryError } from "drizzle-orm/errors";
import pino from "pino";

// Fields a Postgres error carries that say what failed without the values.
// `detail` is left out: it can repeat row values such as an email.
const PG_ERROR_FIELDS = [
  "code",
  "severity",
  "routine",
  "table_name",
  "column_name",
  "constraint_name",
] as const;

const MAX_CAUSE_DEPTH = 3;

const URL_QUERY = /\b((?:https?|wss?):\/\/[^\s"'<>?#]*)[?#][^\s"'<>]*/gi;

// Some providers take secrets in the query, and a failed fetch can name its
// URL in the error.
const withoutUrlQueries = (text: string) =>
  text.replace(URL_QUERY, "$1?[redacted]");

const stackFrames = (stack: string | undefined) =>
  stack
    ?.split("\n")
    .filter((line) => line.trimStart().startsWith("at "))
    .join("\n");

// An error as a plain object, with its cause, so the log shows why a query
// failed instead of only where. Workers prints a bare Error as its stack.
export const serializeError = (err: unknown, depth = 0): unknown => {
  if (typeof err === "string") return withoutUrlQueries(err);
  if (!(err instanceof Error)) return err;

  const out: Record<string, unknown> = {
    type: err.name,
    message: withoutUrlQueries(err.message),
    stack: err.stack && withoutUrlQueries(err.stack),
  };

  if (err instanceof DrizzleQueryError) {
    // Its message and stack repeat the query params, which can hold session
    // token hashes and personal data; the query alone says enough.
    out.type = "DrizzleQueryError";
    out.message = "Failed query";
    out.query = err.query;
    out.stack = stackFrames(err.stack);
  }

  const fields = err as unknown as Record<string, unknown>;
  for (const field of PG_ERROR_FIELDS) {
    if (fields[field] !== undefined) out[field] = fields[field];
  }

  if (err.cause !== undefined && depth < MAX_CAUSE_DEPTH) {
    out.cause = serializeError(err.cause, depth + 1);
  }

  return out;
};

// The keys are the fields the code logs an error or its message under.
const serializers = {
  err: serializeError,
  error: serializeError,
};

// Workers runs pino's browser build, which applies serializers only when asked.
export const createLogger = () =>
  pino({ serializers, browser: { serialize: Object.keys(serializers) } });
