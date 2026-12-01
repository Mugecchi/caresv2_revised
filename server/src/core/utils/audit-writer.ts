import type { DbTransactionClient } from "../database/index.js";

export interface AuditLogInput {
  userId: number | null;
  ordinanceId: number | null;
  action: string;
}

/**
 * Centralized audit trail writer.
 * Always supplies `timestamp: new Date()` because `records_logs.timestamp` has no DB default (`PCR-07`).
 */
export async function writeAuditLog(
  db: Pick<DbTransactionClient, "records_logs">,
  entry: AuditLogInput
): Promise<void> {
  await db.records_logs.create({
    data: {
      user_id: entry.userId,
      ordinance_id: entry.ordinanceId,
      action: entry.action,
      timestamp: new Date(),
      deleted_at: null
    }
  });
}
