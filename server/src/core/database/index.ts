export {
  ACTIVE_LOG_WHERE,
  ACTIVE_ORDINANCE_WHERE,
  USER_PUBLIC_SELECT,
  findDuplicateActiveDocumentNumber,
  incrementOrdinanceDownloadCount,
  type DbClient,
  type DbDocumentationReportsDelegate,
  type DbOrdinancesDelegate,
  type DbRecordsLogsDelegate,
  type DbSponsorDelegate,
  type DbTransactionClient,
  type DbTransactionOptions,
  type DbUsersDelegate,
  type DbViewersDelegate,
  type UserPublicRecord
} from "./db-client.js";
export {
  buildMariaDbPoolConfig,
  buildPgPoolConfig,
  checkDatabaseHealth,
  createPrismaClient,
  createPrismaDbClient,
  disconnectDatabase,
  getDatabaseDialect,
  getDbClient,
  getPrismaClient,
  prisma,
  type DatabaseDialect,
  type MariaDbPoolConfig
} from "./prisma.js";
export type {
  Prisma,
  documentation_reports,
  ordinances,
  records_logs,
  sponsor,
  users,
  viewers
} from "../../generated/prisma/client.js";
