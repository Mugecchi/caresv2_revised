import jwt, { type SignOptions } from "jsonwebtoken";
import type { CanonicalRole } from "@repo/shared";
import { env } from "../../config/env.js";

export interface AuthTokenPayload {
  sub: number;
  username: string;
  role: CanonicalRole;
  type: "access" | "refresh";
}

interface RawJwtPayload {
  sub?: unknown;
  username?: unknown;
  role?: unknown;
  type?: unknown;
}

function parseTokenPayload(
  decoded: string | jwt.JwtPayload,
  expectedType: "access" | "refresh"
): AuthTokenPayload | null {
  if (typeof decoded === "string" || decoded === null) {
    return null;
  }

  const raw = decoded as RawJwtPayload;
  const sub = typeof raw.sub === "number" ? raw.sub : Number(raw.sub);
  if (!Number.isInteger(sub) || sub <= 0) {
    return null;
  }

  if (typeof raw.username !== "string" || raw.username.length === 0) {
    return null;
  }

  if (raw.role !== "admin" && raw.role !== "staff") {
    return null;
  }

  if (raw.type !== expectedType) {
    return null;
  }

  return {
    sub,
    username: raw.username,
    role: raw.role,
    type: expectedType
  };
}

export function signAccessToken(user: {
  id: number;
  username: string;
  role: CanonicalRole;
}): string {
  const options: SignOptions = {
    algorithm: "HS256",
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"]
  };
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
      type: "access"
    },
    env.JWT_ACCESS_SECRET,
    options
  );
}

export function signRefreshToken(user: {
  id: number;
  username: string;
  role: CanonicalRole;
}): string {
  const options: SignOptions = {
    algorithm: "HS256",
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"]
  };
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
      type: "refresh"
    },
    env.JWT_REFRESH_SECRET,
    options
  );
}

export function verifyAccessToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"]
    });
    return parseTokenPayload(decoded, "access");
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      algorithms: ["HS256"]
    });
    return parseTokenPayload(decoded, "refresh");
  } catch {
    return null;
  }
}
