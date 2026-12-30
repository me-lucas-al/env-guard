export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super("VALIDATION_ERROR", 400, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super("UNAUTHORIZED", 401, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission for this action") {
    super("FORBIDDEN", 403, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super("NOT_FOUND", 404, message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super("CONFLICT", 409, message);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = "Request payload exceeds maximum allowed size") {
    super("PAYLOAD_TOO_LARGE", 413, message);
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(message = "Content-Type must be application/json") {
    super("UNSUPPORTED_MEDIA_TYPE", 415, message);
  }
}

export class ProjectLockedError extends AppError {
  constructor(message = "Project vault is locked. Confirm your password to continue") {
    super("PROJECT_LOCKED", 423, message);
  }
}

export class RateLimitedError extends AppError {
  constructor(public readonly retryAfterSeconds: number) {
    super(
      "RATE_LIMITED",
      429,
      `Too many failed attempts. Try again in ${retryAfterSeconds} seconds`,
      { retryAfterSeconds }
    );
  }
}
