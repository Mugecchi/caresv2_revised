import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const DEFAULT_DEV_ACCESS_SECRET = "cares-dev-only-access-secret-change-in-production-32bytes";
const DEFAULT_DEV_REFRESH_SECRET = "cares-dev-only-refresh-secret-change-in-production-32bytes";

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_URL: z.string().url().default("http://localhost:5173"),
  DATABASE_URL: z
    .string()
    .refine(
      (value) =>
        value.startsWith("mysql://") ||
        value.startsWith("mariadb://") ||
        value.startsWith("postgresql://") ||
        value.startsWith("postgres://"),
      "DATABASE_URL must start with mysql://, mariadb://, postgresql://, or postgres://"
    )
    .optional(),
  JWT_ACCESS_SECRET: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_ACCESS_EXPIRES_IN: z.string().min(2).default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().min(2).default("7d"),
  UPLOADS_DIR: z.string().min(1).default("./uploads"),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  TESSERACT_PATH: z.string().trim().min(1).optional(),
  POPPLER_BIN_DIR: z.string().trim().min(1).optional(),
  SERVE_CLIENT_DIST: z.enum(["true", "false"]).default("false"),
  CLIENT_DIST_DIR: z.string().trim().min(1).default("../client/dist")
});

const parsed = rawEnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === "production") {
  if (!data.DATABASE_URL) {
    console.error("DATABASE_URL is required in production.");
    process.exit(1);
  }
  if (!data.JWT_ACCESS_SECRET || data.JWT_ACCESS_SECRET.length < 32) {
    console.error("JWT_ACCESS_SECRET must be at least 32 characters in production.");
    process.exit(1);
  }
  if (!data.JWT_REFRESH_SECRET || data.JWT_REFRESH_SECRET.length < 32) {
    console.error("JWT_REFRESH_SECRET must be at least 32 characters in production.");
    process.exit(1);
  }
}

export const env = {
  NODE_ENV: data.NODE_ENV,
  PORT: data.PORT,
  CLIENT_URL: data.CLIENT_URL,
  DATABASE_URL: data.DATABASE_URL,
  JWT_ACCESS_SECRET:
    data.JWT_ACCESS_SECRET && data.JWT_ACCESS_SECRET.length >= 16
      ? data.JWT_ACCESS_SECRET
      : DEFAULT_DEV_ACCESS_SECRET,
  JWT_REFRESH_SECRET:
    data.JWT_REFRESH_SECRET && data.JWT_REFRESH_SECRET.length >= 16
      ? data.JWT_REFRESH_SECRET
      : DEFAULT_DEV_REFRESH_SECRET,
  JWT_ACCESS_EXPIRES_IN: data.JWT_ACCESS_EXPIRES_IN,
  JWT_REFRESH_EXPIRES_IN: data.JWT_REFRESH_EXPIRES_IN,
  UPLOADS_DIR: path.resolve(data.UPLOADS_DIR),
  TRUST_PROXY: data.TRUST_PROXY,
  TESSERACT_PATH: data.TESSERACT_PATH,
  POPPLER_BIN_DIR: data.POPPLER_BIN_DIR,
  SERVE_CLIENT_DIST: data.SERVE_CLIENT_DIST === "true",
  CLIENT_DIST_DIR: path.resolve(data.CLIENT_DIST_DIR)
} as const;

export type AppEnv = typeof env;
