import type { EnvironmentType } from "@/types/api";

const ENVIRONMENT_LABELS: Record<EnvironmentType, string> = {
  development: "Desenvolvimento",
  staging: "Homologação",
  production: "Produção"
};

export function formatEnvironmentLabel(environment: EnvironmentType): string {
  return ENVIRONMENT_LABELS[environment];
}

export function formatEnvFileDisplayPath(folderPath: string, fileName: string): string {
  const cleaned = folderPath.trim().replace(/^\.\//, "").replace(/\/+$/, "");
  if (!cleaned || cleaned === ".") {
    return fileName;
  }
  return `${cleaned}/${fileName}`;
}
