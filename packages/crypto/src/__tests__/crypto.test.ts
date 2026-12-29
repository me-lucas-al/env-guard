import { describe, expect, it } from "vitest";
import { computeEnvDiff } from "../env-diff.js";
import { HkdfAesGcmCipher } from "../envelope-cipher.js";
import { parseEnvContent, serializeEnvEntries, serializeEnvExample } from "../env-parser.js";
import { Argon2PasswordHasher } from "../password-hasher.js";
import { Sha256TokenGenerator } from "../token-generator.js";

const TEST_MASTER_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("Argon2PasswordHasher", () => {
  it("hashes and verifies valid passwords while rejecting wrong ones", async () => {
    const hasher = new Argon2PasswordHasher();
    const hash = await hasher.hashPassword("VaultPass#2026");

    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await hasher.verifyPassword("VaultPass#2026", hash)).toBe(true);
    expect(await hasher.verifyPassword("WrongPass", hash)).toBe(false);
  }, 15_000);
});

describe("HkdfAesGcmCipher", () => {
  it("encrypts and decrypts secrets per project with unique IVs", () => {
    const cipher = new HkdfAesGcmCipher(TEST_MASTER_KEY);
    const first = cipher.encryptSecret("sk_live_123", "project-a", "file-1:STRIPE_KEY");
    const second = cipher.encryptSecret("sk_live_123", "project-a", "file-1:STRIPE_KEY");

    expect(first.iv).not.toBe(second.iv);
    expect(first.ciphertext).not.toBe(second.ciphertext);
    expect(cipher.decryptSecret(first, "project-a", "file-1:STRIPE_KEY")).toBe("sk_live_123");
  });

  it("rejects wrong projectId, context, tampered ciphertext, and truncated GCM authTag", () => {
    const cipher = new HkdfAesGcmCipher(TEST_MASTER_KEY);
    const payload = cipher.encryptSecret("secret-val", "project-a", "file-1:API_KEY");
    const truncatedTag = Buffer.from(payload.authTag, "base64").subarray(0, 4).toString("base64");

    expect(() => cipher.decryptSecret(payload, "project-b", "file-1:API_KEY")).toThrow();
    expect(() => cipher.decryptSecret(payload, "project-a", "file-1:OTHER_KEY")).toThrow();
    expect(() =>
      cipher.decryptSecret({ ...payload, ciphertext: "AAAA" }, "project-a", "file-1:API_KEY")
    ).toThrow();
    expect(() =>
      cipher.decryptSecret({ ...payload, authTag: truncatedTag }, "project-a", "file-1:API_KEY")
    ).toThrow("Invalid AES-GCM authentication tag length");
  });
});

describe("Sha256TokenGenerator", () => {
  it("creates prefixed tokens and validates strict 64-char SHA-256 hex hashes", () => {
    const generator = new Sha256TokenGenerator();
    const generated = generator.generateToken("eg_live_");

    expect(generated.plainToken.startsWith("eg_live_")).toBe(true);
    expect(generated.tokenPrefix).toHaveLength(14);
    expect(generator.verifyTokenHash(generated.plainToken, generated.tokenHash)).toBe(true);
    expect(generator.verifyTokenHash(generated.plainToken, `${generated.tokenHash}xyz`)).toBe(
      false
    );
    expect(generator.verifyTokenHash("eg_live_wrong", generated.tokenHash)).toBe(false);
  });
});

describe("env-parser and env-diff", () => {
  it("round-trips backslashes, quotes, exports example, and computes diffs", () => {
    const original = [
      { key: "WIN_PATH", value: "C:\\new\\folder" },
      { key: "DATABASE_URL", value: "postgres://localhost:5432/app" },
      { key: "PORT", value: "3000" }
    ];
    const serialized = serializeEnvEntries(original);
    const reparsed = parseEnvContent(serialized);

    expect(reparsed).toEqual(original);
    expect(serializeEnvEntries([])).toBe("");
    expect(serializeEnvExample(original)).toBe("WIN_PATH=\nDATABASE_URL=\nPORT=\n");

    const diff = computeEnvDiff(original, [
      { key: "PORT", value: "4000" },
      { key: "LOCAL_ONLY", value: "1" }
    ]);
    expect(diff).toEqual({
      missingLocally: ["WIN_PATH", "DATABASE_URL"],
      extraLocally: ["LOCAL_ONLY"],
      changed: ["PORT"],
      unchangedCount: 0
    });
  });
});
