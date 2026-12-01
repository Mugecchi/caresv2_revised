export const UPLOAD_SUBDIRS = {
  ORDINANCES: "ordinances",
  DOCUMENTATION_REPORTS: "documentation_reports",
  AVATARS: "avatars"
} as const;

export type UploadSubdir = (typeof UPLOAD_SUBDIRS)[keyof typeof UPLOAD_SUBDIRS];

export const UPLOAD_LIMITS = {
  ORDINANCE_MAX_BYTES: 25 * 1024 * 1024,
  REPORT_MAX_BYTES: 25 * 1024 * 1024,
  AVATAR_MAX_BYTES: 5 * 1024 * 1024
} as const;

export const ALLOWED_ORDINANCE_EXTENSIONS = [".pdf", ".doc", ".docx"] as const;

export const ALLOWED_ORDINANCE_MIMES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
] as const;

export const ALLOWED_REPORT_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".png",
  ".jpg",
  ".jpeg"
] as const;

export const ALLOWED_REPORT_MIMES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "image/jpeg"
] as const;

export const ALLOWED_AVATAR_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"] as const;

export const ALLOWED_AVATAR_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp"
] as const;

export const ALLOWED_OCR_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".webp"] as const;

export const ALLOWED_OCR_MIMES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp"
] as const;

export const INLINE_SAFE_MIMES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp"
] as const;

export const EXTENSION_TO_MIME: Readonly<Record<string, string>> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
};
