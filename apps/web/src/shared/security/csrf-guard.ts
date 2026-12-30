const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface CsrfCheckInput {
  method: string;
  pathname: string;
  expectedOrigin: string;
  originHeader: string | null;
  secFetchSiteHeader: string | null;
}

export function isCsrfRequestAllowed(input: CsrfCheckInput): boolean {
  if (!MUTATING_METHODS.has(input.method.toUpperCase())) {
    return true;
  }
  if (!input.pathname.startsWith("/api/") || input.pathname.startsWith("/api/mcp/")) {
    return true;
  }

  const fetchSite = input.secFetchSiteHeader?.trim().toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const origin = input.originHeader?.trim();
  if (origin) {
    try {
      const normalizedOrigin = new URL(origin).origin;
      const normalizedExpected = new URL(input.expectedOrigin).origin;
      if (normalizedOrigin !== normalizedExpected) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}
