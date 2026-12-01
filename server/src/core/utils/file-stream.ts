import fs from "node:fs";
import type { Response } from "express";
import { INLINE_SAFE_MIMES } from "@repo/shared";
import type { ResolvedStoredFile } from "./file-security.js";

function sanitizeHeaderFilename(name: string): string {
  const cleaned = name.replace(/["\\\r\n;]/g, "_").trim();
  return cleaned.length > 0 ? cleaned : "document";
}

export function streamResolvedFile(
  res: Response,
  file: ResolvedStoredFile,
  options: { inline?: boolean; downloadFileName?: string } = {}
): void {
  const safeName = sanitizeHeaderFilename(options.downloadFileName ?? file.fileName);
  const canInline =
    Boolean(options.inline) &&
    (INLINE_SAFE_MIMES as readonly string[]).includes(file.mimeType);

  const disposition = canInline ? "inline" : "attachment";

  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, max-age=300");
  res.setHeader(
    "Content-Disposition",
    `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`
  );

  const stream = fs.createReadStream(file.absolutePath);
  stream.on("error", () => {
    if (!res.headersSent) {
      res.status(404).json({ success: false, message: "Stored file could not be read." });
    } else {
      res.end();
    }
  });
  stream.pipe(res);
}
