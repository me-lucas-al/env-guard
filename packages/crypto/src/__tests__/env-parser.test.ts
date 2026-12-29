import { describe, expect, it } from "vitest";
import { parseEnvContent, serializeEnvEntries } from "../env-parser.js";

describe("env-parser round-trip serialization", () => {
  it("preserves spaces, hashes, quotes, backslashes, and multiline PEM secrets", () => {
    const entries = [
      { key: "WITH_SPACES", value: "  hello world  " },
      { key: "CONN_WITH_HASH", value: "postgres://user:p#ss#word@db.local:5432/app" },
      { key: "QUOTED_JSON", value: '{"role":"admin","note":"it\'s ok"}' },
      { key: "BACKSLASHES", value: "C:\\Program Files\\EnvGuard\\n\\t\\" },
      {
        key: "PEM_PRIVATE_KEY",
        value:
          "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQ==\n-----END PRIVATE KEY-----"
      }
    ];

    const serialized = serializeEnvEntries(entries);
    const parsed = parseEnvContent(serialized);

    expect(parsed).toEqual(entries);
  });
});
