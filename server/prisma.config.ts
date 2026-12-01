import "dotenv/config";
import { defineConfig } from "prisma/config";

const rawDatabaseUrl = process.env["DATABASE_URL"];
const mysqlUrl =
  rawDatabaseUrl &&
  (rawDatabaseUrl.startsWith("mysql://") || rawDatabaseUrl.startsWith("mariadb://"))
    ? rawDatabaseUrl
    : undefined;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts"
  },
  ...(mysqlUrl
    ? {
        datasource: {
          url: mysqlUrl
        }
      }
    : {})
});
