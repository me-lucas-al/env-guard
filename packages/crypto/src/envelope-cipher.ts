import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

export interface EncryptedPayload {
  ciphertext: string;
  iv: string;
  authTag: string;
}

export interface EnvelopeCipher {
  encryptSecret(plainValue: string, projectId: string, context: string): EncryptedPayload;
  decryptSecret(payload: EncryptedPayload, projectId: string, context: string): string;
}

const HKDF_SALT = Buffer.from("env-guard-hkdf-v1", "utf8");
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;
const KEY_LENGTH_BYTES = 32;

export class HkdfAesGcmCipher implements EnvelopeCipher {
  private readonly masterKey: Buffer;

  constructor(masterKeyHex: string) {
    const normalized = masterKeyHex.trim();
    if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
      throw new Error("ENV_GUARD_MASTER_KEY must be a 64-character hex string");
    }
    this.masterKey = Buffer.from(normalized, "hex");
  }

  private deriveProjectKey(projectId: string): Buffer {
    const info = Buffer.from(`env-guard:project:${projectId}`, "utf8");
    const derived = hkdfSync("sha256", this.masterKey, HKDF_SALT, info, KEY_LENGTH_BYTES);
    return Buffer.from(derived);
  }

  encryptSecret(plainValue: string, projectId: string, context: string): EncryptedPayload {
    if (!projectId || !context) {
      throw new Error("projectId and context are required for encryption");
    }
    const projectKey = this.deriveProjectKey(projectId);
    try {
      const iv = randomBytes(IV_LENGTH_BYTES);
      const cipher = createCipheriv("aes-256-gcm", projectKey, iv, {
        authTagLength: AUTH_TAG_LENGTH_BYTES
      });
      cipher.setAAD(Buffer.from(`${projectId}:${context}`, "utf8"));
      const encrypted = Buffer.concat([cipher.update(plainValue, "utf8"), cipher.final()]);
      const authTag = cipher.getAuthTag();
      return {
        ciphertext: encrypted.toString("base64"),
        iv: iv.toString("base64"),
        authTag: authTag.toString("base64")
      };
    } finally {
      projectKey.fill(0);
    }
  }

  decryptSecret(payload: EncryptedPayload, projectId: string, context: string): string {
    if (!projectId || !context) {
      throw new Error("projectId and context are required for decryption");
    }
    const iv = Buffer.from(payload.iv, "base64");
    const authTag = Buffer.from(payload.authTag, "base64");
    if (iv.length !== IV_LENGTH_BYTES) {
      throw new Error("Invalid AES-GCM IV length");
    }
    if (authTag.length !== AUTH_TAG_LENGTH_BYTES) {
      throw new Error("Invalid AES-GCM authentication tag length");
    }
    const projectKey = this.deriveProjectKey(projectId);
    try {
      const ciphertext = Buffer.from(payload.ciphertext, "base64");
      const decipher = createDecipheriv("aes-256-gcm", projectKey, iv, {
        authTagLength: AUTH_TAG_LENGTH_BYTES
      });
      decipher.setAAD(Buffer.from(`${projectId}:${context}`, "utf8"));
      decipher.setAuthTag(authTag);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return decrypted.toString("utf8");
    } finally {
      projectKey.fill(0);
    }
  }
}
