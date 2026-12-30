export function getMasterKeyHex(): string {
  const configured = process.env.ENV_GUARD_MASTER_KEY?.trim();
  if (!configured) {
    throw new Error("ENV_GUARD_MASTER_KEY environment variable is required");
  }
  return configured;
}

export function getUnlockTtlMs(): number {
  const minutes = Number(process.env.UNLOCK_TTL_MINUTES ?? "10");
  const validMinutes = Number.isFinite(minutes) && minutes > 0 ? minutes : 10;
  return validMinutes * 60 * 1000;
}

export function getSessionTtlMs(): number {
  const hours = Number(process.env.SESSION_TTL_HOURS ?? "24");
  const validHours = Number.isFinite(hours) && hours > 0 ? hours : 24;
  return validHours * 60 * 60 * 1000;
}

export function isOpenRegistrationEnabled(): boolean {
  return process.env.ALLOW_REGISTRATION?.trim().toLowerCase() === "true";
}

export function isTrustProxyEnabled(): boolean {
  return process.env.TRUST_PROXY?.trim().toLowerCase() === "true";
}

export function getTrustedProxyHops(): number {
  const raw = Number(process.env.TRUSTED_PROXY_HOPS ?? "1");
  return Number.isInteger(raw) && raw > 0 ? raw : 1;
}
