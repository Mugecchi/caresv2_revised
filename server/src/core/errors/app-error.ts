import { HTTP_STATUS } from "@repo/shared";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: Record<string, string[]>;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    errors?: Record<string, string[]>,
    isOperational = true
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, new.target);
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Bad request.", errors?: Record<string, string[]>) {
    super(message, HTTP_STATUS.BAD_REQUEST, errors);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required.") {
    super(message, HTTP_STATUS.UNAUTHORIZED);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super(message, HTTP_STATUS.FORBIDDEN);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found.") {
    super(message, HTTP_STATUS.NOT_FOUND);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource conflict.", errors?: Record<string, string[]>) {
    super(message, HTTP_STATUS.CONFLICT, errors);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = "Uploaded file exceeds the maximum allowed size.") {
    super(message, HTTP_STATUS.PAYLOAD_TOO_LARGE);
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(message = "Unsupported file type or corrupted file signature.") {
    super(message, HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = "Too many requests. Please try again later.") {
    super(message, HTTP_STATUS.TOO_MANY_REQUESTS);
  }
}
