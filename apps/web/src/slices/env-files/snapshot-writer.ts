import type { DecryptedEnvVariable, EnvCryptoMapper } from "./env-crypto-mapper";
import type { EnvVersionRepository } from "./env-files.repository";
import type { EnvVariablesRepository } from "./env-variables.repository";

export class SnapshotWriter {
  constructor(
    private readonly variablesRepository: EnvVariablesRepository,
    private readonly versionRepository: EnvVersionRepository,
    private readonly cryptoMapper: EnvCryptoMapper
  ) {}

  async writeInitialSnapshot(
    projectId: string,
    fileId: string,
    createdBy: string | null
  ): Promise<void> {
    const snapshot = this.cryptoMapper.encryptSnapshot(projectId, fileId, 1, []);
    await this.versionRepository.createVersionSnapshot({
      envFileId: fileId,
      versionNumber: 1,
      encryptedSnapshot: snapshot.ciphertext,
      iv: snapshot.iv,
      authTag: snapshot.authTag,
      createdBy
    });
  }

  async replaceAndSnapshot(input: {
    projectId: string;
    fileId: string;
    nextVersion: number;
    variables: DecryptedEnvVariable[];
    createdBy: string | null;
  }): Promise<void> {
    const encryptedVars = this.cryptoMapper.encryptVariables(
      input.projectId,
      input.fileId,
      input.variables
    );
    const snapshot = this.cryptoMapper.encryptSnapshot(
      input.projectId,
      input.fileId,
      input.nextVersion,
      input.variables
    );
    await this.variablesRepository.replaceVariablesWithSnapshot(input.fileId, encryptedVars, {
      versionNumber: input.nextVersion,
      encryptedSnapshot: snapshot.ciphertext,
      iv: snapshot.iv,
      authTag: snapshot.authTag,
      createdBy: input.createdBy
    });
  }
}
