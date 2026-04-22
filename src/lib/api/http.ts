export type ApiFetchOptions = RequestInit & {
  /**
   * Timeout in milliseconds. Implemented via AbortController.
   * Defaults to 12s.
   */
  timeoutMs?: number;
  /**
   * Next.js fetch options (revalidate, tags, etc.).
   * Kept as `unknown` to avoid coupling this layer to Next types.
   */
  next?: unknown;
};

export class ApiError extends Error {
  readonly status: number;
  readonly url: string;
  readonly bodyText?: string;

  constructor(input: { status: number; url: string; message: string; bodyText?: string }) {
    super(input.message);
    this.name = "ApiError";
    this.status = input.status;
    this.url = input.url;
    this.bodyText = input.bodyText;
  }
}

export async function fetchJson<T>(url: string, options: ApiFetchOptions = {}): Promise<T> {
  const { timeoutMs = 12_000, headers, signal, ...rest } = options;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...rest,
      signal: signal ?? controller.signal,
      headers: {
        Accept: "application/json",
        ...(headers ?? {}),
      },
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => undefined);
      throw new ApiError({
        status: res.status,
        url,
        message: `Request failed: ${res.status} ${res.statusText}`,
        bodyText,
      });
    }

    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

