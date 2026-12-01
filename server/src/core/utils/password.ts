import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;

/**
 * Verifies a plaintext password against an existing bcrypt hash.
 * Supports legacy PHP `password_hash()` (`$2y$`) as well as Node `$2b$` and `$2a$` hashes (`PCR-03`).
 */
export async function verifyPassword(plaintext: string, storedHash: string): Promise<boolean> {
  if (!plaintext || !storedHash) {
    return false;
  }

  const normalizedHash = storedHash.startsWith("$2y$")
    ? `$2b$${storedHash.slice(4)}`
    : storedHash;

  if (
    !normalizedHash.startsWith("$2a$") &&
    !normalizedHash.startsWith("$2b$")
  ) {
    return false;
  }

  try {
    return await bcrypt.compare(plaintext, normalizedHash);
  } catch {
    return false;
  }
}

/**
 * Hashes a plaintext password using bcrypt (`$2b$`, cost factor 12).
 */
export async function hashPassword(plaintext: string): Promise<string> {
  return bcrypt.hash(plaintext, BCRYPT_COST);
}
