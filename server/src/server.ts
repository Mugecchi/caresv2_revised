import { app } from "./app.js";
import { env } from "./config/env.js";
import { disconnectDatabase, getDatabaseDialect } from "./core/database/index.js";
import { logger } from "./core/logging/logger.js";
import { ensureUploadDirectories } from "./core/utils/file-security.js";

async function bootstrap(): Promise<void> {
  await ensureUploadDirectories(env.UPLOADS_DIR);

  const server = app.listen(env.PORT, () => {
    logger.info("server_started", {
      port: env.PORT,
      nodeEnv: env.NODE_ENV,
      clientUrl: env.CLIENT_URL,
      uploadsDir: env.UPLOADS_DIR,
      databaseDialect: env.DATABASE_URL ? getDatabaseDialect(env.DATABASE_URL) : "unconfigured"
    });
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info("server_shutting_down", { signal });
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

void bootstrap();
