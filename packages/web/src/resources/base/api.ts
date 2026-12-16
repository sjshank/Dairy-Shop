import FetchClient from "./fetch-client";
import GraphqlClient from "./graphql-client";

/** Every resource returned by the API has a string id. */
export interface ResourceModel {
  id: string;
}

/** Base URL of the API (local Express server in development). */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

/**
 * Generic REST client for a resource collection (mirrors LPS `BaseApi`).
 * Subclasses set the endpoint and add resource-specific calls.
 * @template RM - resource model
 * @template WM - write model sent on create/update
 */
export abstract class BaseApi<RM extends ResourceModel, WM = Omit<RM, "id">> {
  protected client = new FetchClient(API_BASE_URL);
  protected graphqlClient = new GraphqlClient(`${API_BASE_URL}/graphql`);

  /**
   * @param endpoint - collection path, e.g. `/products`
   */
  protected constructor(protected endpoint: string) {}

  /**
   * Lists the collection.
   * @param query - optional query string parameters
   * @returns resources
   */
  public async getAll(query?: Record<string, string | undefined>): Promise<RM[]> {
    const { data } = await this.client.fetch<RM[]>({ endpoint: this.endpoint, query });
    return data;
  }

  /**
   * Executes a GraphQL query and returns the collection selected by its root field.
   * @param query - GraphQL document
   * @param field - root response field containing the collection
   * @param variables - GraphQL operation variables
   * @returns resources from the selected field
   */
  public async getGraphqlAll<
    TField extends string,
    TResponse extends { [key in TField]: RM[] },
    TVariables extends object,
  >(query: string, field: TField, variables: TVariables): Promise<TResponse[TField]> {
    const data = await this.graphqlClient.request<TResponse, TVariables>({
      query,
      variables,
    });
    const resources = data[field];
    if (!Array.isArray(resources)) {
      throw new Error(`GraphQL response field "${field}" was not a list`);
    }
    return resources;
  }

  /**
   * Gets one resource.
   * @param id - resource id
   * @returns resource
   */
  public async findById(id: string): Promise<RM> {
    const { data } = await this.client.fetch<RM>({ endpoint: `${this.endpoint}/${id}` });
    return data;
  }

  /**
   * Executes a GraphQL query and returns one nullable resource from its root field.
   * @param query - GraphQL document
   * @param field - root response field containing the resource
   * @param variables - GraphQL operation variables
   * @returns resource, or null when the field has no result
   */
  public async findGraphqlOne<
    TField extends string,
    TResponse extends { [key in TField]: RM | null },
    TVariables extends object,
  >(query: string, field: TField, variables: TVariables): Promise<TResponse[TField]> {
    const data = await this.graphqlClient.request<TResponse, TVariables>({
      query,
      variables,
    });
    if (!Object.hasOwn(data, field)) {
      throw new Error(`GraphQL response did not include field "${field}"`);
    }
    return data[field];
  }

  /**
   * Creates a resource.
   * @param item - write model
   * @returns created resource
   */
  public async create(item: WM): Promise<RM> {
    const { data } = await this.client.fetch<RM>({ method: "POST", endpoint: this.endpoint, data: item });
    return data;
  }

  /**
   * Replaces a resource.
   * @param id - resource id
   * @param item - write model
   * @returns updated resource
   */
  public async update(id: string, item: WM): Promise<RM> {
    const { data } = await this.client.fetch<RM>({ method: "PUT", endpoint: `${this.endpoint}/${id}`, data: item });
    return data;
  }

  /**
   * Deletes a resource.
   * @param id - resource id
   */
  public async delete(id: string): Promise<void> {
    await this.client.fetch<undefined>({ method: "DELETE", endpoint: `${this.endpoint}/${id}` });
  }
}
