import { authStore } from "@/stores/auth";

interface GraphqlErrorPayload {
  message: string;
  extensions?: Record<string, unknown>;
}

interface GraphqlResponse<TData> {
  data?: TData | null;
  errors?: GraphqlErrorPayload[];
}

export interface GraphqlRequest<TVariables extends object = Record<string, never>> {
  query: string;
  variables?: TVariables;
}

/** Error returned by a failed GraphQL request. */
export class GraphqlRequestError extends Error {
  public name = "GraphqlRequestError";

  /**
   * @param message - GraphQL or transport error message
   * @param statusCode - HTTP status (0 when the API could not be reached)
   * @param graphQLErrors - GraphQL errors returned by the server
   */
  public constructor(
    message: string,
    public statusCode: number,
    public graphQLErrors: GraphqlErrorPayload[] = [],
  ) {
    super(message);
  }
}

/** Sends typed GraphQL operations and returns their data. */
export default class GraphqlClient {
  /**
   * @param endpoint - GraphQL endpoint URL
   */
  public constructor(private endpoint: string) {}

  /**
   * Executes a GraphQL operation, adding the current session token when available.
   * @param request - operation document and optional variables
   * @returns GraphQL data
   */
  public async request<TData, TVariables extends object = Record<string, never>>({
    query,
    variables,
  }: GraphqlRequest<TVariables>): Promise<TData> {
    const headers = new Headers({ "Content-Type": "application/json" });
    const { token } = authStore.getState();
    if (token) headers.set("Authorization", `Bearer ${token}`);

    let response: Response;
    try {
      response = await fetch(this.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ query, ...(variables === undefined ? {} : { variables }) }),
      });
    } catch {
      throw new GraphqlRequestError("Unable to reach the API. Is `pnpm dev:api` running?", 0);
    }

    let result: GraphqlResponse<TData>;
    try {
      result = (await response.json()) as GraphqlResponse<TData>;
    } catch {
      throw new GraphqlRequestError(
        `GraphQL server returned an invalid response (${response.status})`,
        response.status,
      );
    }

    if (result.errors?.length) {
      throw new GraphqlRequestError(
        result.errors.map(({ message }) => message).join("; "),
        response.status,
        result.errors,
      );
    }
    if (!response.ok) {
      throw new GraphqlRequestError(`GraphQL request failed with status ${response.status}`, response.status);
    }
    if (result.data === undefined || result.data === null) {
      throw new GraphqlRequestError("GraphQL response did not include data", response.status);
    }

    return result.data;
  }
}
