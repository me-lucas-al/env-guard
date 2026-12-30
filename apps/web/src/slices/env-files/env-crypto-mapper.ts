import type { EncryptedPayload, EnvEntry, EnvelopeCipher } from "@env-guard/crypto";
import type {
  EncryptedVariableWrite,
  StoredEncryptedVariable,
  StoredVersionSnapshot
} from "./env-files.repository";

export interface DecryptedEnvVariable {
  key: string;
  value: string;
  description: string;
}

export class EnvCryptoMapper {
  constructor(private readonly cipher: EnvelopeCipher) {}

  private decryptPair(p: EncryptedPayload, projId: string, a: string, b: string): string {
    try {
      return this.cipher.decryptSecret(p, projId, a);
    } catch {
      return this.cipher.decryptSecret(p, projId, b);
    }
  }

  encryptVariables(
    projectId: string,
    fileId: string,
    variables: DecryptedEnvVariable[]
  ): EncryptedVariableWrite[] {
    return variables.map((entry) => {
      const enc = this.cipher.encryptSecret(entry.value, projectId, `var:${fileId}:${entry.key}`);
      return {
        key: entry.key,
        encryptedValue: enc.ciphertext,
        iv: enc.iv,
        authTag: enc.authTag,
        description: entry.description
      };
    });
  }

  decryptVariables(
    projectId: string,
    fileId: string,
    records: StoredEncryptedVariable[]
  ): DecryptedEnvVariable[] {
    return records
      .map((rec) => ({
        key: rec.key,
        value: this.decryptPair(
          { ciphertext: rec.encryptedValue, iv: rec.iv, authTag: rec.authTag },
          projectId,
          `var:${fileId}:${rec.key}`,
          `${fileId}:${rec.key}`
        ),
        description: rec.description
      }))
      .sort((a, b) => a.key.localeCompare(b.key));
  }

  encryptSnapshot(
    projectId: string,
    fileId: string,
    versionNumber: number,
    variables: EnvEntry[]
  ): EncryptedPayload {
    return this.cipher.encryptSecret(
      JSON.stringify(variables),
      projectId,
      `snap:${fileId}:v${versionNumber}`
    );
  }

  decryptSnapshot(
    projectId: string,
    fileId: string,
    snapshot: StoredVersionSnapshot
  ): DecryptedEnvVariable[] {
    const raw = this.decryptPair(
      { ciphertext: snapshot.encryptedSnapshot, iv: snapshot.iv, authTag: snapshot.authTag },
      projectId,
      `snap:${fileId}:v${snapshot.versionNumber}`,
      `${fileId}:v${snapshot.versionNumber}`
    );
    const parsed = JSON.parse(raw) as EnvEntry[];
    return parsed.map((item) => ({
      key: item.key,
      value: item.value,
      description: item.description ?? ""
    }));
  }
}
