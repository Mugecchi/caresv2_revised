export const ORDINANCE_SORT_OPTIONS = [
  "newest",
  "oldest",
  "number_asc",
  "number_desc",
  "most_downloaded"
] as const;

export type OrdinanceSortOption = (typeof ORDINANCE_SORT_OPTIONS)[number];

export const ORDINANCE_DELETED_FILTERS = ["false", "true", "all"] as const;

export type OrdinanceDeletedFilter = (typeof ORDINANCE_DELETED_FILTERS)[number];

export const COMMON_ORDINANCE_STATUSES = [
  "Approved",
  "Enacted",
  "Pending",
  "Amended",
  "Repealed",
  "Draft"
] as const;

export const COMMON_DOCUMENT_TYPES = [
  "Ordinance",
  "Executive Order",
  "Memo",
  "Resolution",
  "Endorsement",
  "Contract of Service",
  "Office Order"
] as const;
