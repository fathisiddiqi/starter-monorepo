import type { Context } from "hono";
import { BadRequestError, UnauthorizedError } from "@/lib/error";
import type { HttpContext } from "@/types";

export const requireUser = (c: Context<HttpContext>) => {
  const user = c.var.user;
  if (!user) {
    throw new UnauthorizedError("Unauthorized");
  }
  return user;
};

export const requireSession = (c: Context<HttpContext>) => {
  const session = c.var.session;
  if (!session) {
    throw new UnauthorizedError("Unauthorized");
  }
  return session;
};

export const requireTenant = (c: Context<HttpContext>) => {
  const tenant = c.var.tenant;
  if (!tenant) {
    throw new BadRequestError("Workspace tidak ditemukan");
  }
  return tenant;
};

export const requireParam = (c: Context<HttpContext>, name: string) => {
  const value = c.req.param(name);
  if (!value) {
    throw new BadRequestError(`Parameter ${name} wajib diisi`);
  }
  return value;
};
