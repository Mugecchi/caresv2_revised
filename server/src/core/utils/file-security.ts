import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_AVATAR_EXTENSIONS,
  ALLOWED_AVATAR_MIMES,
  ALLOWED_ORDINANCE_EXTENSIONS,
  ALLOWED_ORDINANCE_MIMES,
  ALLOWED_REPORT_EXTENSIONS,
  ALLOWED_REPORT_MIMES,
  EXTENSION_TO_MIME,
  UPLOAD_LIMITS,
  UPLOAD_SUBDIRS,
  type UploadSubdir
} from "@repo/shared";
import {
  BadRequestError,
  NotFoundError,
  PayloadTooLargeError,
  UnsupportedMediaTypeError
} from "../errors/app-error.js";

export type UploadPolicyKind = "ordinance" | "report" | "avatar";

interface UploadPolicy {
  subdir: UploadSubdir;
  maxBytes: number;
  extensions: readonly string[];
  mimes: readonly string[];
}

const UPLOAD_POLICIES: Readonly<Record<UploadPolicyKind, UploadPolicy>> = {
  ordinance: {
    subdir: UPLOAD_SUBDIRS.ORDINANCES,
    maxBytes: UPLOAD_LIMITS.ORDINANCE_MAX_BYTES,
    extensions: ALLOWED_ORDINANCE_EXTENSIONS,
    mimes: ALLOWED_ORDINANCE_MIMES
  },
  report: {
    subdir: UPLOAD_SUBDIRS.DOCUMENTATION_REPORTS,
    maxBytes: UPLOAD_LIMITS.REPORT_MAX_BYTES,
    extensions: ALLOWED_REPORT_EXTENSIONS,
    mimes: ALLOWED_REPORT_MIMES
  },
  avatar: {
    subdir: UPLOAD_SUBDIRS.AVATARS,
    maxBytes: UPLOAD_LIMITS.AVATAR_MAX_BYTES,
    extensions: ALLOWED_AVATAR_EXTENSIONS,
    mimes: ALLOWED_AVATAR_MIMES
  }
};

function hasPrefix(buffer: Buffer, bytes: readonly number[]): boolean {
  if (buffer.length < bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buffer[i] !== bytes[i]) return false;
  }
  return true;
}

/**
 * Inspects file magic bytes and verifies they match the declared extension (`SR-06`).
 */
export function verifyMagicBytesForExtension(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;

  switch (ext) {
    case ".pdf":
      // %PDF-
      return hasPrefix(buffer, [0x25, 0x50, 0x44, 0x46, 0x2d]);
    case ".docx":
    case ".xlsx":
      // OOXML ZIP header: PK\x03\x04
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case ".doc":
    case ".xls":
      // Legacy OLE2 Compound Document header: D0 CF 11 E0 A1 B1 1A E1
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case ".png":
      // PNG signature: 89 50 4E 47 0D 0A 1A 0A
      return hasPrefix(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case ".jpg":
    case ".jpeg":
      // JPEG SOI marker: FF D8 FF
      return hasPrefix(buffer, [0xff, 0xd8, 0xff]);
    case ".webp":
      // RIFF....WEBP
      return (
        buffer.length >= 12 &&
        hasPrefix(buffer, [0x52, 0x49, 0x46, 0x46]) &&
        buffer[8] === 0x57 &&
        buffer[9] === 0x45 &&
        buffer[10] === 0x42 &&
        buffer[11] === 0x50
      );
    default:
      return false;
  }
}

export interface ValidatedUpload {
  extension: string;
  mimeType: string;
  buffer: Buffer;
}

export function validateUploadedFile(
  file: Express.Multer.File,
  kind: UploadPolicyKind
): ValidatedUpload {
  const policy = UPLOAD_POLICIES[kind];

  if (!file.buffer || file.buffer.length === 0) {
    throw new BadRequestError("Uploaded file is empty.");
  }

  if (file.size > policy.maxBytes || file.buffer.length > policy.maxBytes) {
    throw new PayloadTooLargeError(
      `File exceeds maximum allowed size of ${Math.round(policy.maxBytes / (1024 * 1024))} MB.`
    );
  }

  const ext = path.extname(file.originalname).toLowerCase();
  if (!policy.extensions.includes(ext)) {
    throw new UnsupportedMediaTypeError(
      `Unsupported file extension "${ext || "unknown"}". Allowed: ${policy.extensions.join(", ")}.`
    );
  }

  const normalizedMime = file.mimetype.toLowerCase();
  if (
    normalizedMime !== "application/octet-stream" &&
    !policy.mimes.includes(normalizedMime)
  ) {
    throw new UnsupportedMediaTypeError(
      `Unsupported MIME type "${file.mimetype}".`
    );
  }

  if (!verifyMagicBytesForExtension(file.buffer, ext)) {
    throw new UnsupportedMediaTypeError(
      "File content does not match its declared file extension."
    );
  }

  const canonicalMime = EXTENSION_TO_MIME[ext] ?? "application/octet-stream";

  return {
    extension: ext,
    mimeType: canonicalMime,
    buffer: file.buffer
  };
}

export async function ensureUploadDirectories(uploadsDir: string): Promise<void> {
  await fs.mkdir(uploadsDir, { recursive: true });
  await Promise.all(
    Object.values(UPLOAD_SUBDIRS).map((sub) =>
      fs.mkdir(path.join(uploadsDir, sub), { recursive: true })
    )
  );
}

/**
 * Validates and persists an uploaded file using a random UUID filename under `UPLOADS_DIR/<subdir>/`.
 * Returns a portable relative POSIX path suitable for `ordinances.file_path`, `documentation_reports.filepath`,
 * or `users.user_image`.
 */
export async function saveUploadedFile(
  uploadsDir: string,
  file: Express.Multer.File,
  kind: UploadPolicyKind
): Promise<string> {
  const validated = validateUploadedFile(file, kind);
  const policy = UPLOAD_POLICIES[kind];
  const targetDir = path.join(uploadsDir, policy.subdir);
  await fs.mkdir(targetDir, { recursive: true });

  const fileName = `${crypto.randomUUID()}${validated.extension}`;
  const fullPath = path.join(targetDir, fileName);
  await fs.writeFile(fullPath, validated.buffer, { mode: 0o640 });

  return `${policy.subdir}/${fileName}`;
}

/**
 * Normalizes legacy stored relative paths (e.g., `uploads/foo.pdf`, `./uploads/foo.pdf`, `/uploads/foo.pdf`)
 * and rejects traversal (`..`), null bytes, Windows drive paths, or symlink escapes outside `uploadsDir`.
 */
export function normalizeLegacyRelativePath(rawStoredPath: string): string {
  if (!rawStoredPath || rawStoredPath.includes("\0")) {
    throw new BadRequestError("Invalid stored file path.");
  }

  let normalized = rawStoredPath.trim().replace(/\\/g, "/");
  normalized = normalized.replace(/^\.\/+/, "").replace(/^\/+/, "");

  if (normalized.toLowerCase().startsWith("uploads/")) {
    normalized = normalized.slice("uploads/".length);
  }

  if (
    !normalized ||
    /^[a-zA-Z]:/.test(normalized) ||
    normalized.split("/").some((segment) => segment === ".." || segment === ".")
  ) {
    throw new BadRequestError("Invalid stored file path.");
  }

  return normalized;
}

export interface ResolvedStoredFile {
  absolutePath: string;
  relativePath: string;
  fileName: string;
  extension: string;
  mimeType: string;
}

function isPathWithinRoot(root: string, candidate: string): boolean {
  if (process.platform === "win32") {
    const normRoot = root.toLowerCase();
    const normCand = candidate.toLowerCase();
    return normCand === normRoot || normCand.startsWith(`${normRoot}${path.sep}`);
  }
  return candidate === root || candidate.startsWith(`${root}${path.sep}`);
}

export async function resolveStoredFilePath(
  uploadsDir: string,
  rawStoredPath: string | null | undefined
): Promise<ResolvedStoredFile> {
  if (!rawStoredPath || !rawStoredPath.trim()) {
    throw new NotFoundError("Requested file is not attached to this record.");
  }

  const relativePath = normalizeLegacyRelativePath(rawStoredPath);
  const rootAbs = path.resolve(uploadsDir);
  const candidateAbs = path.resolve(rootAbs, relativePath);

  if (!isPathWithinRoot(rootAbs, candidateAbs)) {
    throw new BadRequestError("Path escapes upload storage root.");
  }

  let realRoot: string;
  let realCandidate: string;
  try {
    realRoot = await fs.realpath(rootAbs);
    realCandidate = await fs.realpath(candidateAbs);
  } catch {
    throw new NotFoundError("Stored file could not be found on disk.");
  }

  if (!isPathWithinRoot(realRoot, realCandidate)) {
    throw new BadRequestError("Resolved symlink escapes upload storage root.");
  }

  const stat = await fs.stat(realCandidate);
  if (!stat.isFile()) {
    throw new NotFoundError("Stored path is not a readable file.");
  }

  const fileName = path.basename(realCandidate);
  const extension = path.extname(fileName).toLowerCase();
  const mimeType = EXTENSION_TO_MIME[extension] ?? "application/octet-stream";

  return {
    absolutePath: realCandidate,
    relativePath,
    fileName,
    extension,
    mimeType
  };
}

export async function safeUnlinkStoredFile(
  uploadsDir: string,
  rawStoredPath: string | null | undefined
): Promise<void> {
  if (!rawStoredPath || !rawStoredPath.trim()) {
    return;
  }

  try {
    const resolved = await resolveStoredFilePath(uploadsDir, rawStoredPath);
    await fs.unlink(resolved.absolutePath);
  } catch {
    // Best-effort cleanup: ignore missing files or already-deleted legacy paths
  }
}

export function extractFileMeta(rawStoredPath: string | null | undefined): {
  hasFile: boolean;
  fileName: string | null;
  fileExtension: string | null;
} {
  if (!rawStoredPath || !rawStoredPath.trim()) {
    return { hasFile: false, fileName: null, fileExtension: null };
  }
  const clean = rawStoredPath.trim().replace(/\\/g, "/");
  const fileName = path.posix.basename(clean) || null;
  const ext = fileName ? path.posix.extname(fileName).toLowerCase() || null : null;
  return {
    hasFile: Boolean(fileName),
    fileName,
    fileExtension: ext
  };
}
