import cors from "cors";
import express from "express";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { ApiError } from "./lib/errors.js";
import { logger } from "./lib/logger.js";
import { healthRouter } from "./routes/health.js";
import { hotelsRouter } from "./routes/hotels.js";
import { searchRouter } from "./routes/search.js";
import { staticRouter } from "./routes/static.js";

export const app = express();

app.use(
  pinoHttp({
    logger,
  }),
);
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());

app.use("/api", healthRouter);
app.use("/api", searchRouter);
app.use("/api", hotelsRouter);
app.use("/api", staticRouter);

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (error instanceof ApiError) {
      res.status(error.statusCode).json({
        code: error.code,
        message: error.message,
        details: error.details,
      });
      return;
    }

    if (error instanceof Error) {
      logger.error({ error }, "Unhandled error");
      res.status(500).json({ code: "internal_error", message: error.message });
      return;
    }

    res.status(500).json({ code: "internal_error", message: "Unknown error" });
  },
);
