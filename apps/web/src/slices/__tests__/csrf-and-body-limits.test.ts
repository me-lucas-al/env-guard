import type { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { PayloadTooLargeError, UnsupportedMediaTypeError } from "@/shared/errors/app-error";
import { parseJsonBody } from "@/shared/http/parse-body";
import { isCsrfRequestAllowed } from "@/shared/security/csrf-guard";
import {
  envVariableInputSchema,
  saveEnvVariablesSchema
} from "@/slices/env-files/env-files.schema";

function makeFakeRequest(body: string, headers: Record<string, string>): NextRequest {
  const headerMap = new Headers(headers);
  return {
    headers: headerMap,
    text: async () => body
  } as unknown as NextRequest;
}

describe("CSRF guard, parseJsonBody limits, and env schema bounds", () => {
  it("blocks cross-origin and same-site subdomain mutations while exempting /api/mcp", () => {
    expect(
      isCsrfRequestAllowed({
        method: "POST",
        pathname: "/api/projects/x/members",
        expectedOrigin: "https://vault.example.com",
        originHeader: "https://evil.example.com",
        secFetchSiteHeader: "same-site"
      })
    ).toBe(false);
    expect(
      isCsrfRequestAllowed({
        method: "POST",
        pathname: "/api/projects/x/members",
        expectedOrigin: "https://vault.example.com",
        originHeader: "https://vault.example.com",
        secFetchSiteHeader: "same-origin"
      })
    ).toBe(true);
    expect(
      isCsrfRequestAllowed({
        method: "POST",
        pathname: "/api/mcp/push",
        expectedOrigin: "https://vault.example.com",
        originHeader: "https://other.example.com",
        secFetchSiteHeader: "cross-site"
      })
    ).toBe(true);
  });

  it("enforces application/json Content-Type (415) and body size limit (413)", async () => {
    const schema = z.object({ ok: z.boolean() });
    await expect(
      parseJsonBody(makeFakeRequest('{"ok":true}', { "content-type": "text/plain" }), schema)
    ).rejects.toThrow(UnsupportedMediaTypeError);

    await expect(
      parseJsonBody(
        makeFakeRequest('{"ok":true}', {
          "content-type": "application/json",
          "content-length": "999999"
        }),
        schema,
        1024
      )
    ).rejects.toThrow(PayloadTooLargeError);
  });

  it("bounds env variable values at 64 KiB and max 1000 variables per file", () => {
    expect(
      envVariableInputSchema.safeParse({ key: "BIG", value: "x".repeat(65_537) }).success
    ).toBe(false);
    const tooMany = Array.from({ length: 1001 }, (_, idx) => ({
      key: `K_${idx}`,
      value: "1"
    }));
    expect(saveEnvVariablesSchema.safeParse({ variables: tooMany }).success).toBe(false);
  });
});
