import { createFactory } from "hono/factory";
import type { HttpContext } from "@/types";

export const appFactory = createFactory<HttpContext>();
