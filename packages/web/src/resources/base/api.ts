import FetchClient from "./fetch-client";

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
   * Gets one resource.
   * @param id - resource id
   * @returns resource
   */
  public async findById(id: string): Promise<RM> {
    const { data } = await this.client.fetch<RM>({ endpoint: `${this.endpoint}/${id}` });
    return data;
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
