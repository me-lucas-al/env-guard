import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, RateLimitedError } from "./app-error";

export function mapErrorToHttpResponse(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Dados da requisição inválidos",
          details: error.flatten().fieldErrors
        }
      },
      { status: 400 }
    );
  }

  if (error instanceof RateLimitedError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details
        }
      },
      {
        status: error.statusCode,
        headers: { "Retry-After": String(error.retryAfterSeconds) }
      }
    );
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details
        }
      },
      { status: error.statusCode }
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Erro interno inesperado do servidor"
      }
    },
    { status: 500 }
  );
}
