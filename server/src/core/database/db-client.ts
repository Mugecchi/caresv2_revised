import {
  Prisma,
  type PrismaClient as MysqlPrismaClient
} from "../../generated/prisma/client.js";
import type {
  Prisma as PgPrisma,
  PrismaClient as PgPrismaClient
} from "../../generated/prisma-pg/client.js";

/**
 * Authoritative safe projection for `users` queries (PCR-10).
 * Strictly omits `password` so bcrypt hashes are never leaked into DTOs or relation joins.
 */
export const USER_PUBLIC_SELECT = {
  id: true,
  username: true,
  role: true,
  user_firstname: true,
  user_middlename: true,
  user_lastname: true,
  user_office: true,
  user_email: true,
  user_image: true
} as const satisfies Prisma.usersSelect;

export type UserPublicRecord = Prisma.usersGetPayload<{
  select: typeof USER_PUBLIC_SELECT;
}>;

/**
 * Mandatory soft-delete isolation filter for active ordinances.
 * Must be merged into every public query and active-tab listing.
 */
export const ACTIVE_ORDINANCE_WHERE = {
  is_deleted: false
} as const satisfies Prisma.ordinancesWhereInput;

/**
 * Mandatory soft-archive isolation filter for active audit trail records.
 */
export const ACTIVE_LOG_WHERE = {
  deleted_at: null
} as const satisfies Prisma.records_logsWhereInput;

export interface DbTransactionOptions {
  maxWait?: number;
  timeout?: number;
  isolationLevel?: Prisma.TransactionIsolationLevel;
}

export interface DbOrdinancesDelegate {
  findUnique<T extends Prisma.ordinancesFindUniqueArgs>(
    args: Prisma.SelectSubset<T, Prisma.ordinancesFindUniqueArgs>
  ): Promise<Prisma.Result<Prisma.ordinancesDelegate, T, "findUnique">>;
  findFirst<T extends Prisma.ordinancesFindFirstArgs>(
    args?: Prisma.SelectSubset<T, Prisma.ordinancesFindFirstArgs>
  ): Promise<Prisma.Result<Prisma.ordinancesDelegate, T, "findFirst">>;
  findMany<T extends Prisma.ordinancesFindManyArgs>(
    args?: Prisma.SelectSubset<T, Prisma.ordinancesFindManyArgs>
  ): Promise<Prisma.Result<Prisma.ordinancesDelegate, T, "findMany">>;
  create<T extends Prisma.ordinancesCreateArgs>(
    args: Prisma.SelectSubset<T, Prisma.ordinancesCreateArgs>
  ): Promise<Prisma.Result<Prisma.ordinancesDelegate, T, "create">>;
  update<T extends Prisma.ordinancesUpdateArgs>(
    args: Prisma.SelectSubset<T, Prisma.ordinancesUpdateArgs>
  ): Promise<Prisma.Result<Prisma.ordinancesDelegate, T, "update">>;
  updateMany<T extends Prisma.ordinancesUpdateManyArgs>(
    args: Prisma.SelectSubset<T, Prisma.ordinancesUpdateManyArgs>
  ): Promise<Prisma.BatchPayload>;
  count(args?: Omit<Prisma.ordinancesCountArgs, "select">): Promise<number>;
  aggregate(args: {
    where?: Prisma.ordinancesWhereInput;
    _sum: { download_count: true };
  }): Promise<{ _sum: { download_count: number | null } }>;
}

export interface DbDocumentationReportsDelegate {
  findUnique<T extends Prisma.documentation_reportsFindUniqueArgs>(
    args: Prisma.SelectSubset<T, Prisma.documentation_reportsFindUniqueArgs>
  ): Promise<Prisma.Result<Prisma.documentation_reportsDelegate, T, "findUnique">>;
  findFirst<T extends Prisma.documentation_reportsFindFirstArgs>(
    args?: Prisma.SelectSubset<T, Prisma.documentation_reportsFindFirstArgs>
  ): Promise<Prisma.Result<Prisma.documentation_reportsDelegate, T, "findFirst">>;
  findMany<T extends Prisma.documentation_reportsFindManyArgs>(
    args?: Prisma.SelectSubset<T, Prisma.documentation_reportsFindManyArgs>
  ): Promise<Prisma.Result<Prisma.documentation_reportsDelegate, T, "findMany">>;
  create<T extends Prisma.documentation_reportsCreateArgs>(
    args: Prisma.SelectSubset<T, Prisma.documentation_reportsCreateArgs>
  ): Promise<Prisma.Result<Prisma.documentation_reportsDelegate, T, "create">>;
  update<T extends Prisma.documentation_reportsUpdateArgs>(
    args: Prisma.SelectSubset<T, Prisma.documentation_reportsUpdateArgs>
  ): Promise<Prisma.Result<Prisma.documentation_reportsDelegate, T, "update">>;
  delete<T extends Prisma.documentation_reportsDeleteArgs>(
    args: Prisma.SelectSubset<T, Prisma.documentation_reportsDeleteArgs>
  ): Promise<Prisma.Result<Prisma.documentation_reportsDelegate, T, "delete">>;
  count(args?: Omit<Prisma.documentation_reportsCountArgs, "select">): Promise<number>;
}

export interface DbRecordsLogsDelegate {
  findUnique<T extends Prisma.records_logsFindUniqueArgs>(
    args: Prisma.SelectSubset<T, Prisma.records_logsFindUniqueArgs>
  ): Promise<Prisma.Result<Prisma.records_logsDelegate, T, "findUnique">>;
  findFirst<T extends Prisma.records_logsFindFirstArgs>(
    args?: Prisma.SelectSubset<T, Prisma.records_logsFindFirstArgs>
  ): Promise<Prisma.Result<Prisma.records_logsDelegate, T, "findFirst">>;
  findMany<T extends Prisma.records_logsFindManyArgs>(
    args?: Prisma.SelectSubset<T, Prisma.records_logsFindManyArgs>
  ): Promise<Prisma.Result<Prisma.records_logsDelegate, T, "findMany">>;
  create<T extends Prisma.records_logsCreateArgs>(
    args: Prisma.SelectSubset<T, Prisma.records_logsCreateArgs>
  ): Promise<Prisma.Result<Prisma.records_logsDelegate, T, "create">>;
  update<T extends Prisma.records_logsUpdateArgs>(
    args: Prisma.SelectSubset<T, Prisma.records_logsUpdateArgs>
  ): Promise<Prisma.Result<Prisma.records_logsDelegate, T, "update">>;
  updateMany<T extends Prisma.records_logsUpdateManyArgs>(
    args: Prisma.SelectSubset<T, Prisma.records_logsUpdateManyArgs>
  ): Promise<Prisma.BatchPayload>;
  count(args?: Omit<Prisma.records_logsCountArgs, "select">): Promise<number>;
}

export interface DbSponsorDelegate {
  findUnique<T extends Prisma.sponsorFindUniqueArgs>(
    args: Prisma.SelectSubset<T, Prisma.sponsorFindUniqueArgs>
  ): Promise<Prisma.Result<Prisma.sponsorDelegate, T, "findUnique">>;
  findFirst<T extends Prisma.sponsorFindFirstArgs>(
    args?: Prisma.SelectSubset<T, Prisma.sponsorFindFirstArgs>
  ): Promise<Prisma.Result<Prisma.sponsorDelegate, T, "findFirst">>;
  findMany<T extends Prisma.sponsorFindManyArgs>(
    args?: Prisma.SelectSubset<T, Prisma.sponsorFindManyArgs>
  ): Promise<Prisma.Result<Prisma.sponsorDelegate, T, "findMany">>;
  create<T extends Prisma.sponsorCreateArgs>(
    args: Prisma.SelectSubset<T, Prisma.sponsorCreateArgs>
  ): Promise<Prisma.Result<Prisma.sponsorDelegate, T, "create">>;
  update<T extends Prisma.sponsorUpdateArgs>(
    args: Prisma.SelectSubset<T, Prisma.sponsorUpdateArgs>
  ): Promise<Prisma.Result<Prisma.sponsorDelegate, T, "update">>;
  delete<T extends Prisma.sponsorDeleteArgs>(
    args: Prisma.SelectSubset<T, Prisma.sponsorDeleteArgs>
  ): Promise<Prisma.Result<Prisma.sponsorDelegate, T, "delete">>;
  count(args?: Omit<Prisma.sponsorCountArgs, "select">): Promise<number>;
}

export interface DbUsersDelegate {
  findUnique<T extends Prisma.usersFindUniqueArgs>(
    args: Prisma.SelectSubset<T, Prisma.usersFindUniqueArgs>
  ): Promise<Prisma.Result<Prisma.usersDelegate, T, "findUnique">>;
  findFirst<T extends Prisma.usersFindFirstArgs>(
    args?: Prisma.SelectSubset<T, Prisma.usersFindFirstArgs>
  ): Promise<Prisma.Result<Prisma.usersDelegate, T, "findFirst">>;
  findMany<T extends Prisma.usersFindManyArgs>(
    args?: Prisma.SelectSubset<T, Prisma.usersFindManyArgs>
  ): Promise<Prisma.Result<Prisma.usersDelegate, T, "findMany">>;
  create<T extends Prisma.usersCreateArgs>(
    args: Prisma.SelectSubset<T, Prisma.usersCreateArgs>
  ): Promise<Prisma.Result<Prisma.usersDelegate, T, "create">>;
  update<T extends Prisma.usersUpdateArgs>(
    args: Prisma.SelectSubset<T, Prisma.usersUpdateArgs>
  ): Promise<Prisma.Result<Prisma.usersDelegate, T, "update">>;
  delete<T extends Prisma.usersDeleteArgs>(
    args: Prisma.SelectSubset<T, Prisma.usersDeleteArgs>
  ): Promise<Prisma.Result<Prisma.usersDelegate, T, "delete">>;
  upsert<T extends Prisma.usersUpsertArgs>(
    args: Prisma.SelectSubset<T, Prisma.usersUpsertArgs>
  ): Promise<Prisma.Result<Prisma.usersDelegate, T, "upsert">>;
  count(args?: Omit<Prisma.usersCountArgs, "select">): Promise<number>;
}

export interface DbViewersDelegate {
  findFirst<T extends Prisma.viewersFindFirstArgs>(
    args?: Prisma.SelectSubset<T, Prisma.viewersFindFirstArgs>
  ): Promise<Prisma.Result<Prisma.viewersDelegate, T, "findFirst">>;
  findMany<T extends Prisma.viewersFindManyArgs>(
    args?: Prisma.SelectSubset<T, Prisma.viewersFindManyArgs>
  ): Promise<Prisma.Result<Prisma.viewersDelegate, T, "findMany">>;
  create<T extends Prisma.viewersCreateArgs>(
    args: Prisma.SelectSubset<T, Prisma.viewersCreateArgs>
  ): Promise<Prisma.Result<Prisma.viewersDelegate, T, "create">>;
  createMany<T extends Prisma.viewersCreateManyArgs>(
    args?: Prisma.SelectSubset<T, Prisma.viewersCreateManyArgs>
  ): Promise<Prisma.BatchPayload>;
  count(args?: Omit<Prisma.viewersCountArgs, "select">): Promise<number>;
}

/**
 * Structural transaction client satisfied by both MySQL and PostgreSQL Prisma 7
 * interactive TransactionClients as well as test-injected transaction harnesses.
 */
export interface DbTransactionClient {
  readonly ordinances: DbOrdinancesDelegate;
  readonly documentation_reports: DbDocumentationReportsDelegate;
  readonly records_logs: DbRecordsLogsDelegate;
  readonly sponsor: DbSponsorDelegate;
  readonly users: DbUsersDelegate;
  readonly viewers: DbViewersDelegate;
  $queryRaw<T = unknown>(
    query: TemplateStringsArray | Prisma.Sql,
    ...values: readonly unknown[]
  ): Promise<T>;
  $executeRaw(
    query: TemplateStringsArray | Prisma.Sql,
    ...values: readonly unknown[]
  ): Promise<number>;
}

/**
 * Unified structural database client DI boundary satisfied directly by BOTH:
 * - Production MySQL Prisma 7 `PrismaClient` (`src/generated/prisma`)
 * - Development PostgreSQL Prisma 7 `PrismaClient` (`src/generated/prisma-pg`)
 * - Strongly typed test doubles in `server/tests/**`
 */
export interface DbClient extends DbTransactionClient {
  $transaction<R>(
    fn: (tx: DbTransactionClient) => Promise<R>,
    options?: DbTransactionOptions
  ): Promise<R>;
  $disconnect(): Promise<void>;
}

/**
 * Compile-time guarantees that both MySQL and PostgreSQL Prisma 7 clients
 * satisfy `DbClient` and `DbTransactionClient` directly without `any` or casts.
 */
export function _assertMysqlPrismaClientSatisfiesDbClient(client: MysqlPrismaClient): DbClient {
  return client;
}
export function _assertMysqlPrismaTxSatisfiesDbTx(
  tx: Prisma.TransactionClient
): DbTransactionClient {
  return tx;
}
export function _assertPgPrismaClientSatisfiesDbClient(client: PgPrismaClient): DbClient {
  return client;
}
export function _assertPgPrismaTxSatisfiesDbTx(
  tx: PgPrisma.TransactionClient
): DbTransactionClient {
  return tx;
}

/**
 * Dialect-safe atomic increment of `ordinances.download_count` for an active (non-deleted)
 * ordinance, treating legacy NULL values as 0 -> 1 (`PCR-04`).
 *
 * Uses `is_deleted = false` which executes identically on both PostgreSQL and MySQL.
 * Returns the number of affected rows (1 if incremented, 0 if missing or soft-deleted).
 */
export async function incrementOrdinanceDownloadCount(
  db: Pick<DbClient, "$executeRaw">,
  ordinanceId: number
): Promise<number> {
  return db.$executeRaw(
    Prisma.sql`UPDATE ordinances SET download_count = COALESCE(download_count, 0) + 1 WHERE id = ${ordinanceId} AND is_deleted = false`
  );
}

/**
 * Dialect-safe case-insensitive duplicate check for active (non-deleted) records
 * sharing the same `document_type` and any equivalent `number` key.
 * Executes identically on both MySQL (production) and PostgreSQL (dev mirror).
 */
export async function findDuplicateActiveDocumentNumber(
  db: Pick<DbTransactionClient, "$queryRaw">,
  documentType: string,
  candidateLowerNumbers: readonly string[],
  excludeId?: number
): Promise<{ id: number; number: string | null } | null> {
  if (candidateLowerNumbers.length === 0) {
    return null;
  }

  const normalizedType = documentType.trim().toLowerCase();
  const rows = await db.$queryRaw<Array<{ id: number; number: string | null }>>(
    excludeId !== undefined
      ? Prisma.sql`
          SELECT id, number
          FROM ordinances
          WHERE is_deleted = false
            AND id <> ${excludeId}
            AND LOWER(TRIM(COALESCE(document_type, ''))) = ${normalizedType}
            AND LOWER(TRIM(COALESCE(number, ''))) IN (${Prisma.join(candidateLowerNumbers)})
          LIMIT 1
        `
      : Prisma.sql`
          SELECT id, number
          FROM ordinances
          WHERE is_deleted = false
            AND LOWER(TRIM(COALESCE(document_type, ''))) = ${normalizedType}
            AND LOWER(TRIM(COALESCE(number, ''))) IN (${Prisma.join(candidateLowerNumbers)})
          LIMIT 1
        `
  );

  return rows[0] ?? null;
}
