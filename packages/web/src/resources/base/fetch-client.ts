import { authStore } from "@/stores/auth";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Standard API envelope returned by every endpoint. */
export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error?: string;
  errorDetails?: unknown;
}

/** Zod `flattenError` shape returned by the backend validator in `errorDetails`. */
export interface ValidationErrorDetails {
  formErrors: string[];
  fieldErrors: Record<string, string[] | undefined>;
}

/** Error thrown for any non-2xx response or network failure. */
export class ApiRequestError extends Error {
  public name = "ApiRequestError";

  /**
   * @param message - error message from the API (or a network message)
   * @param statusCode - HTTP status (0 when the API could not be reached)
   * @param errorDetails - structured details, e.g. validation errors
   */
  public constructor(
    message: string,
    public statusCode: number,
    public errorDetails?: unknown,
  ) {
    super(message);
  }

  /** Field-level validation messages, when the API returned a 400 validation error. */
  public get fieldErrors(): Record<string, string[] | undefined> {
    return (this.errorDetails as ValidationErrorDetails | undefined)?.fieldErrors ?? {};
  }
}

interface FetchProps {
  endpoint: string;
  method?: Method;
  data?: unknown;
  query?: Record<string, string | number | undefined | null>;
}

/**
 * Thin wrapper over `fetch` (mirrors LPS `FetchClient`): wraps request bodies as `{ data }`,
 * adds the session's JWT as a bearer token, parses the JSON envelope, and throws
 * `ApiRequestError` on failure.
 */
export default class FetchClient {
  /**
   * @param baseUrl - API origin
   * @param headers - default headers
   */
  public constructor(
    protected baseUrl: string,
    protected headers: HeadersInit = { "Content-Type": "application/json" },
  ) {}

  /**
   * Performs a request.
   * @param props - request description
   * @returns parsed response envelope
   */
  public async fetch<T>({ method = "GET", endpoint, data, query }: FetchProps): Promise<ApiEnvelope<T>> {
    const params = new URLSearchParams();
    Object.entries(query ?? {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    });
    const queryString = params.size ? `?${params.toString()}` : "";

    let response: Response;
    const headers = new Headers(this.headers);
    const { token } = authStore.getState();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    try {
      response = await fetch(`${this.baseUrl}${endpoint}${queryString}`, {
        method,
        headers,
        body: data === undefined ? undefined : JSON.stringify({ data }),
      });
    } catch {
      throw new ApiRequestError("Unable to reach the API. Is `pnpm dev:api` running?", 0);
    }

    const text = await response.text();
    let json: Partial<ApiEnvelope<T>>;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { error: text || response.statusText };
    }

    if (!response.ok || json.success === false) {
      throw new ApiRequestError(json.error ?? `Request failed: ${response.status}`, response.status, json.errorDetails);
    }
    return json as ApiEnvelope<T>;
  }
}
