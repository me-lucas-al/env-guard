export interface EnvEntry {
  key: string;
  value: string;
  description?: string;
}

const ENV_KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

function stripSurroundingQuotes(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (trimmed.length < 2) {
    return trimmed;
  }
  const first = trimmed[0];
  const last = trimmed[trimmed.length - 1];
  if (first === '"' && last === '"') {
    return trimmed.slice(1, -1).replace(/\\([\\n"])/g, (_, token: string) => {
      if (token === "n") {
        return "\n";
      }
      return token;
    });
  }
  if (first === "'" && last === "'") {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function formatEnvValue(value: string): string {
  const needsQuotes = /[\s#"'=`\\]/.test(value) || value.includes("\n");
  if (!needsQuotes) {
    return value;
  }
  const escaped = value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
  return `"${escaped}"`;
}

export function isValidEnvKey(key: string): boolean {
  return ENV_KEY_PATTERN.test(key);
}

export function parseEnvContent(content: string): EnvEntry[] {
  const entriesByKey = new Map<string, EnvEntry>();
  const lines = content.split(/\r?\n/);

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const cleanLine = trimmed.startsWith("export ") ? trimmed.slice(7).trim() : trimmed;
    const separatorIndex = cleanLine.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }
    const key = cleanLine.slice(0, separatorIndex).trim();
    if (!isValidEnvKey(key)) {
      throw new Error(`Invalid environment variable key: ${key}`);
    }
    const rawValue = cleanLine.slice(separatorIndex + 1);
    entriesByKey.set(key, { key, value: stripSurroundingQuotes(rawValue) });
  }

  return Array.from(entriesByKey.values());
}

export function serializeEnvEntries(entries: EnvEntry[]): string {
  if (entries.length === 0) {
    return "";
  }
  return entries.map((entry) => `${entry.key}=${formatEnvValue(entry.value)}`).join("\n") + "\n";
}

export function serializeEnvExample(entries: EnvEntry[]): string {
  if (entries.length === 0) {
    return "";
  }
  const lines = entries.map((entry) => {
    const cleanDesc = entry.description?.replace(/\r?\n/g, " ").trim();
    const prefix = cleanDesc ? `# ${cleanDesc}\n` : "";
    return `${prefix}${entry.key}=`;
  });
  return lines.join("\n") + "\n";
}
