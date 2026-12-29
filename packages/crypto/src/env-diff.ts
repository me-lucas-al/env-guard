import type { EnvEntry } from "./env-parser.js";

export interface EnvDiffSummary {
  missingLocally: string[];
  extraLocally: string[];
  changed: string[];
  unchangedCount: number;
}

export function computeEnvDiff(
  remoteEntries: EnvEntry[],
  localEntries: EnvEntry[]
): EnvDiffSummary {
  const remoteMap = new Map(remoteEntries.map((entry) => [entry.key, entry.value]));
  const localMap = new Map(localEntries.map((entry) => [entry.key, entry.value]));
  const missingLocally: string[] = [];
  const extraLocally: string[] = [];
  const changed: string[] = [];
  let unchangedCount = 0;

  for (const [key, remoteValue] of remoteMap) {
    if (!localMap.has(key)) {
      missingLocally.push(key);
      continue;
    }
    if (localMap.get(key) !== remoteValue) {
      changed.push(key);
      continue;
    }
    unchangedCount += 1;
  }

  for (const key of localMap.keys()) {
    if (!remoteMap.has(key)) {
      extraLocally.push(key);
    }
  }

  return { missingLocally, extraLocally, changed, unchangedCount };
}
