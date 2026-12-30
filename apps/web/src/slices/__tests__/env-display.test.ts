import { describe, expect, it } from "vitest";
import { formatEnvFileDisplayPath, formatEnvironmentLabel } from "@/shared/lib/env-display";

describe("env-display helpers", () => {
  it("formats environment names in Portuguese and hides root dot prefix", () => {
    expect(formatEnvironmentLabel("development")).toBe("Desenvolvimento");
    expect(formatEnvironmentLabel("staging")).toBe("Homologação");
    expect(formatEnvironmentLabel("production")).toBe("Produção");

    expect(formatEnvFileDisplayPath(".", ".env")).toBe(".env");
    expect(formatEnvFileDisplayPath("./", ".env")).toBe(".env");
    expect(formatEnvFileDisplayPath("", ".env.local")).toBe(".env.local");
    expect(formatEnvFileDisplayPath("./apps/web/", ".env.local")).toBe("apps/web/.env.local");
    expect(formatEnvFileDisplayPath("apps/web", ".env.local")).toBe("apps/web/.env.local");
  });
});
