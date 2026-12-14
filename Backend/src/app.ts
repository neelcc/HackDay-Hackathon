import express from "express";
import cors from "cors";
import helmet from "helmet";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.js";
import { env } from "./config/env.js";
import userRouter from "./routes/user.routes.js";
import { requireAuth } from "./middleware/require-auth.js";
import { financeGuard } from "./middleware/finance.js";
import transactions from "./modules/transactions/transaction.routes.js";
import trips from "./modules/trips/trip.routes.js";
import tags from "./modules/tags/tag.routes.js";
import budgets from "./modules/budgets/budget.routes.js";
import analytics from "./modules/analytics/analytics.routes.js";
import { globalErrorHandler } from "./middleware/global-error-handler.js";
import webhookRoutes from "./routes/webhook.routes.js";

export const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Time-Zone", "Idempotency-Key"],
  }),
);

app.all("/api/auth/*splat", toNodeHandler(auth));
app.use("/api/webhooks", webhookRoutes);

app.use(express.json({ limit: "1mb" }));

app.set("json replacer", (_key: string, value: unknown) =>
  typeof value === "bigint" ? value.toString() : value,
);
for (const [resource, router] of Object.entries({
  transactions,
  trips,
  tags,
  budgets,
  analytics,
})) {
  app.use("/api/" + resource, requireAuth, financeGuard, router);
}
app.get("/api/me", async (req, res) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  return res.json(session);
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "hackday",
  });
});

app.use("/api/users", userRouter);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(globalErrorHandler);
