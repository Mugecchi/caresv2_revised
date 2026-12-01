import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  ALLOWED_OCR_EXTENSIONS,
  ALLOWED_OCR_MIMES,
  UPLOAD_LIMITS
} from "@repo/shared";
import { env } from "../../config/env.js";
import {
  AppError,
  BadRequestError,
  PayloadTooLargeError,
  UnsupportedMediaTypeError
} from "../../core/errors/app-error.js";
import { verifyMagicBytesForExtension } from "../../core/utils/file-security.js";

const execFileAsync = promisify(execFile);

const SUBPROCESS_TIMEOUT_MS = 30_000;
const MIN_EMBEDDED_TEXT_ALNUM = 80;

function resolveOcrBinary(tool: "tesseract" | "pdftotext" | "pdftoppm" | "pdfinfo"): string {
  const isWin = process.platform === "win32";
  if (tool === "tesseract") {
    return env.TESSERACT_PATH ?? (isWin ? "tesseract.exe" : "tesseract");
  }
  const exeName = isWin ? `${tool}.exe` : tool;
  return env.POPPLER_BIN_DIR ? path.join(env.POPPLER_BIN_DIR, exeName) : exeName;
}

export interface RawOcrResult {
  method: "pdf-text" | "tesseract-ocr" | "image-ocr";
  pagesProcessed: number;
  totalPages: number;
  text: string;
  warnings: string[];
}

function isErrnoCode(err: unknown, code: string): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === code
  );
}

async function runBinary(
  tool: "tesseract" | "pdftotext" | "pdftoppm" | "pdfinfo",
  args: string[]
): Promise<{ stdout: string; stderr: string }> {
  const binary = resolveOcrBinary(tool);
  try {
    const result = await execFileAsync(binary, args, {
      timeout: SUBPROCESS_TIMEOUT_MS,
      maxBuffer: 10 * 1024 * 1024
    });
    return {
      stdout: typeof result.stdout === "string" ? result.stdout : String(result.stdout),
      stderr: typeof result.stderr === "string" ? result.stderr : String(result.stderr)
    };
  } catch (err) {
    if (isErrnoCode(err, "ENOENT")) {
      throw new AppError(
        `OCR dependency "${binary}" was not found. Install Poppler and Tesseract OCR (or set TESSERACT_PATH / POPPLER_BIN_DIR in server/.env).`,
        503
      );
    }
    throw err;
  }
}

async function getPdfPageCount(pdfPath: string): Promise<number> {
  try {
    const { stdout } = await runBinary("pdfinfo", [pdfPath]);
    const match = /^Pages:\s+(\d+)/m.exec(stdout);
    const parsed = match?.[1] ? Number.parseInt(match[1], 10) : 1;
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  } catch {
    return 1;
  }
}

function selectPagesToOcr(totalPages: number): number[] {
  if (totalPages <= 1) return [1];
  if (totalPages === 2) return [1, 2];
  if (totalPages === 3) return [1, 2, 3];
  // Page 1 has header, number, title, sponsor & session date;
  // final two pages typically contain Effectivity, Enacted/Adopted, and Mayor Approval dates.
  return [1, totalPages - 1, totalPages];
}

function validateOcrUpload(file: Express.Multer.File): { ext: string } {
  if (!file.buffer || file.buffer.length === 0) {
    throw new BadRequestError("Uploaded file is empty.");
  }

  if (
    file.size > UPLOAD_LIMITS.ORDINANCE_MAX_BYTES ||
    file.buffer.length > UPLOAD_LIMITS.ORDINANCE_MAX_BYTES
  ) {
    throw new PayloadTooLargeError("File exceeds maximum allowed size of 25 MB.");
  }

  const ext = path.extname(file.originalname).toLowerCase();
  if (!(ALLOWED_OCR_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new UnsupportedMediaTypeError(
      `OCR supports PDF, PNG, JPG, JPEG, and WebP files (received "${ext || "unknown"}").`
    );
  }

  const mime = file.mimetype.toLowerCase();
  if (
    mime !== "application/octet-stream" &&
    !(ALLOWED_OCR_MIMES as readonly string[]).includes(mime)
  ) {
    throw new UnsupportedMediaTypeError(`Unsupported MIME type "${file.mimetype}".`);
  }

  if (!verifyMagicBytesForExtension(file.buffer, ext)) {
    throw new UnsupportedMediaTypeError(
      "File content does not match its declared file extension."
    );
  }

  return { ext };
}

async function ocrImageFile(imagePath: string): Promise<string> {
  const { stdout } = await runBinary("tesseract", [
    imagePath,
    "stdout",
    "--oem",
    "1",
    "--psm",
    "6",
    "-l",
    "eng"
  ]);
  return stdout.trim();
}

export async function extractDocumentText(
  file: Express.Multer.File
): Promise<RawOcrResult> {
  const { ext } = validateOcrUpload(file);
  const warnings: string[] = [];
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "cares-ocr-"));

  try {
    const inputPath = path.join(tmpDir, `input${ext}`);
    await fs.writeFile(inputPath, file.buffer, { mode: 0o600 });

    if (ext !== ".pdf") {
      const text = await ocrImageFile(inputPath);
      if (text.length < 15) {
        warnings.push("Very little text was detected in this image. Please review all fields.");
      }
      return {
        method: "image-ocr",
        pagesProcessed: 1,
        totalPages: 1,
        text,
        warnings
      };
    }

    const totalPages = await getPdfPageCount(inputPath);

    // Fast path: check for embedded selectable PDF text first
    try {
      const { stdout } = await runBinary("pdftotext", ["-layout", inputPath, "-"]);
      const alnumCount = stdout.replace(/[^a-zA-Z0-9]/g, "").length;
      if (alnumCount >= MIN_EMBEDDED_TEXT_ALNUM) {
        return {
          method: "pdf-text",
          pagesProcessed: totalPages,
          totalPages,
          text: stdout.trim(),
          warnings
        };
      }
    } catch {
      // Fall through to Tesseract OCR if pdftotext fails
    }

    // Scanned PDF path: render key pages to 200 DPI grayscale PNGs and OCR with Tesseract
    const pages = selectPagesToOcr(totalPages);
    if (totalPages > pages.length) {
      warnings.push(
        `Scanned ${pages.length} key pages (pages ${pages.join(", ")}) of ${totalPages} for fast autofill.`
      );
    }

    const pageTexts: string[] = [];
    for (const pageNum of pages) {
      const outPrefix = path.join(tmpDir, `page-${pageNum}`);
      await runBinary("pdftoppm", [
        "-png",
        "-r",
        "200",
        "-gray",
        "-f",
        String(pageNum),
        "-l",
        String(pageNum),
        inputPath,
        outPrefix
      ]);

      const files = await fs.readdir(tmpDir);
      const rendered = files
        .filter((f) => f.startsWith(`page-${pageNum}`) && f.endsWith(".png"))
        .sort();

      for (const pngName of rendered) {
        const pngPath = path.join(tmpDir, pngName);
        const text = await ocrImageFile(pngPath);
        if (text) {
          pageTexts.push(text);
        }
      }
    }

    const combined = pageTexts.join("\n\n--- PAGE BREAK ---\n\n").trim();
    if (combined.length < 25) {
      warnings.push(
        "Low OCR text yield. The scan may be blurry, rotated, or handwritten — please verify fields manually."
      );
    }

    return {
      method: "tesseract-ocr",
      pagesProcessed: pages.length,
      totalPages,
      text: combined,
      warnings
    };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}
