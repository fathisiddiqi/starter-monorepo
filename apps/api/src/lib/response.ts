import type { paginationSchema } from "@starter/schema";
import type { Context } from "hono";
import z, { ZodError } from "zod";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  PayloadTooLargeError,
  TooManyRequestsError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/error";
import type { HttpContext } from "@/types";

export const errorResponse = (c: Context<HttpContext>, err: Error) => {
  let errName = "InternalServerError";
  let message = "internal server error";
  let code = 500;
  let items: object | undefined;

  if (err instanceof BadRequestError) {
    errName = err.name;
    message = err.message;
    code = 400;
  } else if (err instanceof ZodError) {
    errName = "ValidationError";
    message = "validation failed";
    items = z.flattenError(err);
    code = 400;
  } else if (err instanceof ValidationError) {
    errName = err.name;
    message = err.message;
    items = err.items;
    code = 400;
  } else if (err instanceof NotFoundError) {
    errName = err.name;
    message = err.message;
    code = 404;
  } else if (err instanceof ConflictError) {
    errName = err.name;
    message = err.message;
    code = 409;
  } else if (err instanceof UnauthorizedError) {
    errName = err.name;
    message = err.message;
    code = 401;
  } else if (err instanceof ForbiddenError) {
    errName = err.name;
    message = err.message;
    code = 403;
  } else if (err instanceof PayloadTooLargeError) {
    errName = err.name;
    message = err.message;
    code = 413;
  } else if (err instanceof TooManyRequestsError) {
    errName = err.name;
    message = err.message;
    code = 429;
  }

  c.var.logger.error({ err }, "Request failed");

  return c.json(
    {
      err: errName,
      message: message,
      items: items,
    },
    code as any,
  );
};

export const successResponse = (
  c: Context<HttpContext>,
  data: any,
  pagination?: z.infer<typeof paginationSchema>,
  code = 200,
) => {
  const response = {
    data: data,
    pagination: pagination,
  };

  if (![101, 204, 205, 304].includes(code))
    return c.json(response, code as any);

  return c.json(code);
};
