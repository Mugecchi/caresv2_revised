export const API_VERSION = "v1";

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 10;
export const PUBLIC_DEFAULT_PAGE_SIZE = 12;
export const BACKOFFICE_LIST_DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const PUBLIC_MAX_PAGE_SIZE = 50;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503
} as const;

export const COOKIE_NAMES = {
  ACCESS_TOKEN: "cares_access_token",
  REFRESH_TOKEN: "cares_refresh_token"
} as const;

export * from "./roles.js";
export * from "./uploads.js";
export * from "./audit.js";
export * from "./ordinances.js";
