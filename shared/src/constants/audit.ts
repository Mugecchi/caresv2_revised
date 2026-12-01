export const AUDIT_ACTION_PREFIXES = {
  ORDINANCE_CREATED: "Created ordinance",
  ORDINANCE_UPDATED: "Updated ordinance",
  ORDINANCE_SOFT_DELETED: "Soft-deleted ordinance",
  ORDINANCE_RESTORED: "Restored ordinance",
  REPORT_UPLOADED: "Uploaded documentation report",
  REPORT_UPDATED: "Updated documentation report",
  REPORT_DELETED: "Deleted documentation report",
  USER_CREATED: "Created user account",
  USER_UPDATED: "Updated user account",
  USER_PASSWORD_RESET: "Reset password for user",
  USER_DELETED: "Deleted user account"
} as const;

export const AUDIT_EXPORT_MAX_ROWS = 10_000;

export const AUDIT_CSV_HEADERS = [
  "ID",
  "Timestamp",
  "Actor Username",
  "Actor Name",
  "Ordinance ID",
  "Ordinance Number",
  "Ordinance Title",
  "Action",
  "Archived At"
] as const;
