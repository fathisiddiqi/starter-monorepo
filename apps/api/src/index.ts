import { Scalar } from "@scalar/hono-api-reference";
import { requestId } from "hono/request-id";
import { openAPIRouteHandler } from "hono-openapi";
import {
  corsMiddleware,
  dbMiddleware,
  loggerMiddleware,
  rateLimitMiddleware,
} from "@/api/middleware";
import { errorResponse } from "@/lib/response";
import { authAPI } from "./api/auth";
import { notesAPI } from "./api/notes";
import { tenantsAPI } from "./api/tenants";
import { appFactory } from "./lib/app-factory";

const app = appFactory.createApp();
app.use(corsMiddleware);
app.use(requestId());
app.use(loggerMiddleware);
app.use(dbMiddleware);

app.get("/", (c) => {
  return c.text("Hello API!");
});

app.get(
  "/openapi",
  openAPIRouteHandler(app, {
    documentation: {
      info: {
        title: "starter API",
        version: "1.0.0",
        description: "starter API Documentation",
      },
      servers: [{ url: "http://localhost:8787", description: "Local Server" }],
    },
  }),
);

app.get(
  "/reference",
  Scalar({
    url: "/openapi",
    pageTitle: "starter API Reference",
  }),
);

const apiV1 = app.basePath("/api/v1");
apiV1.use(rateLimitMiddleware);

apiV1.route("/auth", authAPI);
apiV1.route("/tenants", tenantsAPI);
apiV1.route("/notes", notesAPI);

app.onError((err, c) => {
  return errorResponse(c, err);
});

export default {
  fetch: app.fetch,
};
