import type { Context } from "hono";
import { ValidationError } from "@/lib/error";
import type { HttpContext } from "@/types";

// Shared hook for `validator(target, schema, validationHook)` on every route:
// a failed parse becomes a 400 with the zod issues under `items`.
export const validationHook = (
  result: { success: boolean; error?: unknown },
  _c: Context<HttpContext>,
) => {
  if (!result.success) {
    throw new ValidationError("failed to validate", result.error as object);
  }
};
