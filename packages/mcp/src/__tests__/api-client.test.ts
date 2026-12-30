import { describe, expect, it } from "vitest";
import { HttpEnvGuardApiClient } from "../api-client.js";

describe("HttpEnvGuardApiClient transport security", () => {
  it("enforces HTTPS for non-localhost URLs while allowing localhost HTTP", () => {
    expect(() => new HttpEnvGuardApiClient("http://vault.prod.internal", "tok")).toThrow(
      "https://"
    );
    expect(() => new HttpEnvGuardApiClient("https://vault.prod.internal", "tok")).not.toThrow();
    expect(() => new HttpEnvGuardApiClient("http://localhost:3000", "tok")).not.toThrow();
    expect(() => new HttpEnvGuardApiClient("http://127.0.0.1:3000", "tok")).not.toThrow();
  });
});
