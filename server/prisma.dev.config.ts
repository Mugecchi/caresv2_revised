import "dotenv/config";
import { defineConfig } from "prisma/config";

const rawDatabaseUrl = process.env["DATABASE_URL"];
const postgresUrl =
  rawDatabaseUrl &&
  (rawDatabaseUrl.startsWith("postgresql://") || rawDatabaseUrl.startsWith("postgres://"))
    ? rawDatabaseUrl
    : undefined;

export default defineConfig({
  schema: "prisma/schema.dev.prisma",
  migrations: {
    path: "prisma/migrations-pg",
    seed: "tsx prisma/seed.ts"
  },
  ...(postgresUrl
    ? {
        datasource: {
          url: postgresUrl
        }
      }
    : {})
});
