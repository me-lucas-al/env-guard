import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export interface GeneratedToken {
  plainToken: string;
  tokenPrefix: string;
  tokenHash: string;
}

export interface TokenGenerator {
  generateToken(prefix: string): GeneratedToken;
  hashToken(plainToken: string): string;
  verifyTokenHash(plainToken: string, expectedHash: string): boolean;
}

const TOKEN_ENTROPY_BYTES = 32;
const PREFIX_VISIBLE_LENGTH = 14;
const SHA256_HEX_PATTERN = /^[0-9a-fA-F]{64}$/;

export class Sha256TokenGenerator implements TokenGenerator {
  generateToken(prefix = "eg_live_"): GeneratedToken {
    const rawSecret = randomBytes(TOKEN_ENTROPY_BYTES).toString("hex");
    const plainToken = `${prefix}${rawSecret}`;
    const tokenPrefix = plainToken.slice(0, PREFIX_VISIBLE_LENGTH);
    const tokenHash = this.hashToken(plainToken);
    return { plainToken, tokenPrefix, tokenHash };
  }

  hashToken(plainToken: string): string {
    return createHash("sha256").update(plainToken, "utf8").digest("hex");
  }

  verifyTokenHash(plainToken: string, expectedHash: string): boolean {
    if (!plainToken || !SHA256_HEX_PATTERN.test(expectedHash)) {
      return false;
    }
    const candidateHash = this.hashToken(plainToken);
    const candidateBuffer = Buffer.from(candidateHash, "hex");
    const expectedBuffer = Buffer.from(expectedHash, "hex");
    if (candidateBuffer.length !== expectedBuffer.length) {
      return false;
    }
    return timingSafeEqual(candidateBuffer, expectedBuffer);
  }
}
