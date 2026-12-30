export class ClientApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ClientApiError";
  }
}

export function isProjectLockedError(error: unknown): boolean {
  return (
    error instanceof ClientApiError && (error.status === 423 || error.code === "PROJECT_LOCKED")
  );
}

export async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers
    }
  });

  const payload = (await response.json().catch(() => ({}))) as {
    error?: { code?: string; message?: string };
  } & T;

  if (!response.ok) {
    throw new ClientApiError(
      response.status,
      payload.error?.code ?? "REQUEST_FAILED",
      payload.error?.message ?? `Falha na requisição (${response.status})`
    );
  }

  return payload;
}
