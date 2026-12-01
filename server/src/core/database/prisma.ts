import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient as MysqlPrismaClient } from "../../generated/prisma/client.js";
import { PrismaClient as PgPrismaClient } from "../../generated/prisma-pg/client.js";
import { env } from "../../config/env.js";
import type { DbClient } from "./db-client.js";

export type DatabaseDialect = "postgresql" | "mysql";

export interface MariaDbPoolConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit: number;
  connectTimeout: number;
  acquireTimeout: number;
  idleTimeout: number;
  allowPublicKeyRetrieval: boolean;
  ssl?: {
    rejectUnauthorized: boolean;
  };
}

function parsePositiveIntEnv(rawValue: string | undefined, fallback: number): number {
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

function resolveDatabaseUrl(databaseUrl?: string): string {
  const resolved = databaseUrl ?? process.env["DATABASE_URL"] ?? env.DATABASE_URL;
  if (!resolved) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return resolved;
}

/**
 * Determines the active database dialect strictly from the `DATABASE_URL` protocol.
 * - `postgresql://` | `postgres://` -> `"postgresql"` (local development mirror)
 * - `mysql://` | `mariadb://` -> `"mysql"` (authoritative production engine)
 */
export function getDatabaseDialect(url?: string): DatabaseDialect {
  const resolvedUrl = resolveDatabaseUrl(url);

  let parsed: URL;
  try {
    parsed = new URL(resolvedUrl);
  } catch {
    throw new Error(
      "DATABASE_URL must be a valid mysql://, mariadb://, postgresql://, or postgres:// connection URL."
    );
  }

  if (parsed.protocol === "postgresql:" || parsed.protocol === "postgres:") {
    return "postgresql";
  }

  if (parsed.protocol === "mysql:" || parsed.protocol === "mariadb:") {
    return "mysql";
  }

  throw new Error(
    `Unsupported DATABASE_URL protocol "${parsed.protocol}". Expected mysql://, mariadb://, postgresql://, or postgres://.`
  );
}

/**
 * Parses a standard `mysql://` or `mariadb://` connection URL into a MariaDB
 * driver pool configuration with safe timeout and TLS defaults.
 */
export function buildMariaDbPoolConfig(databaseUrl: string): MariaDbPoolConfig {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL must be a valid mysql:// or mariadb:// connection URL.");
  }

  if (parsed.protocol !== "mysql:" && parsed.protocol !== "mariadb:") {
    throw new Error("DATABASE_URL must use the mysql:// or mariadb:// protocol.");
  }

  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!database) {
    throw new Error("DATABASE_URL must include a target database name.");
  }

  const port = parsed.port ? Number.parseInt(parsed.port, 10) : 3306;
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("DATABASE_URL contains an invalid port number.");
  }

  const sslFromUrl = parsed.searchParams.get("ssl") === "true";
  const sslEnabled = process.env["DB_SSL"] === "true" || sslFromUrl;

  const poolConfig: MariaDbPoolConfig = {
    host: parsed.hostname,
    port,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    connectionLimit: parsePositiveIntEnv(process.env["DB_POOL_LIMIT"], 10),
    connectTimeout: parsePositiveIntEnv(process.env["DB_CONNECT_TIMEOUT_MS"], 10_000),
    acquireTimeout: parsePositiveIntEnv(process.env["DB_ACQUIRE_TIMEOUT_MS"], 10_000),
    idleTimeout: parsePositiveIntEnv(process.env["DB_IDLE_TIMEOUT_SEC"], 600),
    // Required for MySQL 8 caching_sha2_password over non-SSL local/private networks
    allowPublicKeyRetrieval: !sslEnabled,
    ...(sslEnabled ? { ssl: { rejectUnauthorized: true } } : {})
  };

  return poolConfig;
}

/**
 * Parses a `postgresql://` or `postgres://` connection URL into a `pg.PoolConfig`
 * with aligned pool size, timeout, and TLS defaults for local development.
 */
export function buildPgPoolConfig(databaseUrl: string): pg.PoolConfig {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL must be a valid postgresql:// or postgres:// connection URL.");
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error("DATABASE_URL must use the postgresql:// or postgres:// protocol.");
  }

  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!database) {
    throw new Error("DATABASE_URL must include a target database name.");
  }

  const sslMode = parsed.searchParams.get("sslmode");
  const sslEnabled =
    process.env["DB_SSL"] === "true" || sslMode === "require" || sslMode === "verify-full";

  return {
    connectionString: databaseUrl,
    max: parsePositiveIntEnv(process.env["DB_POOL_LIMIT"], 10),
    connectionTimeoutMillis: parsePositiveIntEnv(process.env["DB_CONNECT_TIMEOUT_MS"], 10_000),
    idleTimeoutMillis: parsePositiveIntEnv(process.env["DB_IDLE_TIMEOUT_SEC"], 600) * 1000,
    ...(sslEnabled ? { ssl: { rejectUnauthorized: true } } : {})
  };
}

function createPgDbClient(databaseUrl: string): { client: DbClient; pool: pg.Pool } {
  const poolConfig = buildPgPoolConfig(databaseUrl);
  const pool = new pg.Pool(poolConfig);
  const adapter = new PrismaPg(pool, { disposeExternalPool: true });
  const rawClient = new PgPrismaClient({
    adapter,
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
  });

  const disconnectWithPool = async (): Promise<void> => {
    try {
      await rawClient.$disconnect();
    } finally {
      if (!pool.ended) {
        await pool.end();
      }
    }
  };

  const managedClient: DbClient = new Proxy<DbClient>(rawClient, {
    get(target, prop) {
      if (prop === "$disconnect") {
        return disconnectWithPool;
      }

      const value: unknown = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    }
  });

  return { client: managedClient, pool };
}

function createMysqlDbClient(databaseUrl: string): DbClient {
  const poolConfig = buildMariaDbPoolConfig(databaseUrl);
  const adapter = new PrismaMariaDb(poolConfig);

  return new MysqlPrismaClient({
    adapter,
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
  });
}

/**
 * Creates a fresh Prisma 7 `DbClient`, automatically selecting:
 * - `@prisma/adapter-pg` (`pg.Pool`) for `postgresql://` / `postgres://` URLs (local dev)
 * - `@prisma/adapter-mariadb` for `mysql://` / `mariadb://` URLs (production)
 */
export function createPrismaClient(databaseUrl?: string): DbClient {
  const resolvedUrl = resolveDatabaseUrl(databaseUrl);
  const dialect = getDatabaseDialect(resolvedUrl);

  if (dialect === "postgresql") {
    return createPgDbClient(resolvedUrl).client;
  }

  return createMysqlDbClient(resolvedUrl);
}

/**
 * Alias for `createPrismaClient` returning a `DbClient`.
 */
export const createPrismaDbClient = createPrismaClient;

let prismaSingleton: DbClient | undefined;
let activePgPool: pg.Pool | undefined;

/**
 * Returns the lazily initialized process-wide `DbClient` singleton.
 * Importing this module in tests does not throw when `DATABASE_URL` is unset.
 */
export function getPrismaClient(): DbClient {
  if (!prismaSingleton) {
    const resolvedUrl = resolveDatabaseUrl();
    const dialect = getDatabaseDialect(resolvedUrl);

    if (dialect === "postgresql") {
      const created = createPgDbClient(resolvedUrl);
      prismaSingleton = created.client;
      activePgPool = created.pool;
    } else {
      prismaSingleton = createMysqlDbClient(resolvedUrl);
      activePgPool = undefined;
    }
  }
  return prismaSingleton;
}

/**
 * Alias for `getPrismaClient` returning the lazily initialized `DbClient` singleton.
 */
export const getDbClient = getPrismaClient;

/**
 * Lazily initialized `DbClient` singleton proxy.
 * Importing `app.ts` or this module without `DATABASE_URL` will not throw until
 * an actual database property or query is invoked.
 */
export const prisma: DbClient = new Proxy<DbClient>({} as DbClient, {
  get(_target, prop) {
    if (prop === "then") {
      return undefined;
    }

    const client = getPrismaClient();
    const value: unknown = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  }
});

/**
 * Lightweight database readiness probe (`SELECT 1`), compatible with both PostgreSQL and MySQL.
 * Accepts an optional injected `DbClient` so health services work seamlessly in tests.
 */
export async function checkDatabaseHealth(
  db?: Pick<DbClient, "$queryRaw">
): Promise<boolean> {
  try {
    const client = db ?? getPrismaClient();
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

/**
 * Gracefully disconnects the lazily initialized Prisma client singleton and closes
 * its underlying connection pool (`pg.Pool` for PostgreSQL or MariaDB pool for MySQL).
 * Safe to call if the database client was never initialized.
 */
export async function disconnectDatabase(): Promise<void> {
  const client = prismaSingleton;
  const pool = activePgPool;
  prismaSingleton = undefined;
  activePgPool = undefined;

  try {
    if (client) {
      await client.$disconnect();
    }
  } finally {
    if (pool && !pool.ended) {
      await pool.end();
    }
  }
}
