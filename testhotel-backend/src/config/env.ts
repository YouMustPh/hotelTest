import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3001),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1),
  RATEHAWK_BASE_URL: z.string().url(),
  RATEHAWK_KEY_ID: z.string().min(1),
  RATEHAWK_API_KEY: z.string().min(1),
  RATEHAWK_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  RATEHAWK_RESULTS_CACHE_TTL_SEC: z.coerce
    .number()
    .int()
    .positive()
    .default(300),
  RATEHAWK_CONTENT_CACHE_TTL_SEC: z.coerce
    .number()
    .int()
    .positive()
    .default(86400),
  RATEHAWK_STATIC_SYNC_ENABLED: z
    .string()
    .optional()
    .transform((value) => value !== "false"),
  RATEHAWK_STATIC_INCREMENTAL_SYNC_INTERVAL_MIN: z.coerce
    .number()
    .int()
    .positive()
    .default(1440),
  RATEHAWK_STATIC_FULL_SYNC_INTERVAL_MIN: z.coerce
    .number()
    .int()
    .positive()
    .default(10080),
  RATEHAWK_STATIC_REGION_SYNC_INTERVAL_MIN: z.coerce
    .number()
    .int()
    .positive()
    .default(10080),
});

export const env = envSchema.parse(process.env);
