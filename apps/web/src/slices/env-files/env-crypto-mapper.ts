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
    return variables.map((variable) => {
      const encrypted = this.cipher.encryptSecret(
        variable.value,
        projectId,
        `var:${fileId}:${variable.key}`
      );
      return {
        key: variable.key,
        encryptedValue: encrypted.ciphertext,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
        description: variable.description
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
          `var:${fileId}:${record.key}`
        ),
        description: record.description
      }))
      .sort((first, second) => first.key.localeCompare(second.key));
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
    const raw = this.cipher.decryptSecret(
      {
        ciphertext: snapshot.encryptedSnapshot,
        iv: snapshot.iv,
        authTag: snapshot.authTag
      },
      projectId,
      `snap:${fileId}:v${snapshot.versionNumber}`
    );
    const parsed = JSON.parse(raw) as EnvEntry[];
    return parsed.map((entry) => ({
      key: entry.key,
      value: entry.value,
      description: entry.description ?? ""
    }));
  }
}
