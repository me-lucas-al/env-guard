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

  encryptVariables(
    projectId: string,
    fileId: string,
    variables: DecryptedEnvVariable[]
  ): EncryptedVariableWrite[] {
    return variables.map((entry) => {
      const encrypted = this.cipher.encryptSecret(entry.value, projectId, `${fileId}:${entry.key}`);
      return {
        key: entry.key,
        encryptedValue: encrypted.ciphertext,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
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
      .map((record) => ({
        key: record.key,
        value: this.cipher.decryptSecret(
          { ciphertext: record.encryptedValue, iv: record.iv, authTag: record.authTag },
          projectId,
          `${fileId}:${record.key}`
        ),
        description: record.description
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
      `${fileId}:v${versionNumber}`
    );
  }

  decryptSnapshot(
    projectId: string,
    fileId: string,
    snapshot: StoredVersionSnapshot
  ): DecryptedEnvVariable[] {
    const raw = this.cipher.decryptSecret(
      {
        ciphertext: snapshot.encryptedSnapshot,
        iv: snapshot.iv,
        authTag: snapshot.authTag
      },
      projectId,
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
