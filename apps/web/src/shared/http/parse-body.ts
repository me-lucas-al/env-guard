import type { NextRequest } from "next/server";
import type { z } from "zod";
import {
  PayloadTooLargeError,
  UnsupportedMediaTypeError,
  ValidationError
} from "@/shared/errors/app-error";

const DEFAULT_MAX_BODY_BYTES = 524_288;

export async function parseJsonBody<S extends z.ZodTypeAny>(
  request: NextRequest,
  schema: S,
  maxBytes = DEFAULT_MAX_BODY_BYTES
): Promise<z.output<S>> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("application/json")) {
    throw new UnsupportedMediaTypeError();
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (!Number.isFinite(declaredLength) || declaredLength < 0 || declaredLength > maxBytes) {
      throw new PayloadTooLargeError();
    }
  }

  const rawText = await request.text();
  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new PayloadTooLargeError();
  }

  let raw: unknown;
  try {
    raw = JSON.parse(rawText);
  } catch {
    throw new ValidationError("O corpo da requisição deve ser um JSON válido");
  }
  return schema.parse(raw);
}
