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
  constructor(message = "Autenticação obrigatória") {
    super("UNAUTHORIZED", 401, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Você não tem permissão para esta ação") {
    super("FORBIDDEN", 403, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Recurso não encontrado") {
    super("NOT_FOUND", 404, message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super("CONFLICT", 409, message);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = "O corpo da requisição excede o tamanho máximo permitido") {
    super("PAYLOAD_TOO_LARGE", 413, message);
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(message = "O cabeçalho Content-Type deve ser application/json") {
    super("UNSUPPORTED_MEDIA_TYPE", 415, message);
  }
}

export class ProjectLockedError extends AppError {
  constructor(message = "O cofre do projeto está bloqueado. Confirme sua senha para continuar") {
    super("PROJECT_LOCKED", 423, message);
  }
}

export class RateLimitedError extends AppError {
  constructor(public readonly retryAfterSeconds: number) {
    super(
      "RATE_LIMITED",
      429,
      `Muitas tentativas inválidas. Tente novamente em ${retryAfterSeconds} segundos`,
      { retryAfterSeconds }
    );
  }
}
