import type { CookieOptions, Response } from "express";
import { COOKIE_NAMES } from "@repo/shared";
import { env } from "../../config/env.js";

const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function baseCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/"
  };
}

export function setAuthCookies(
  res: Response,
  tokens: { accessToken: string; refreshToken: string }
): void {
  res.cookie(COOKIE_NAMES.ACCESS_TOKEN, tokens.accessToken, {
    ...baseCookieOptions(),
    maxAge: ACCESS_MAX_AGE_MS
  });

  res.cookie(COOKIE_NAMES.REFRESH_TOKEN, tokens.refreshToken, {
    ...baseCookieOptions(),
    maxAge: REFRESH_MAX_AGE_MS
  });
}

export function clearAuthCookies(res: Response): void {
  const options = baseCookieOptions();
  res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, options);
  res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, options);
}
