import { API_BASE_URL } from "@/resources/base";
import FetchClient from "@/resources/base/fetch-client";
import { CartModel } from "./models";

/** REST client for `/carts` (not a plain CRUD collection, so it does not extend `BaseApi`). */
class CartsApi {
  private client = new FetchClient(API_BASE_URL);
  private endpoint = "/carts";

  /**
   * Creates an empty cart.
   * @returns new cart
   */
  public async create(): Promise<CartModel> {
    const { data } = await this.client.fetch<CartModel>({ method: "POST", endpoint: this.endpoint });
    return data;
  }

  /**
   * Gets a cart.
   * @param cartId - cart id
   * @returns cart
   */
  public async findById(cartId: string): Promise<CartModel> {
    const { data } = await this.client.fetch<CartModel>({ endpoint: `${this.endpoint}/${cartId}` });
    return data;
  }

  /**
   * Adds units of a product.
   * @param cartId - cart id
   * @param productId - product id
   * @param quantity - units to add
   * @returns updated cart
   */
  public async addItem(cartId: string, productId: string, quantity: number): Promise<CartModel> {
    const { data } = await this.client.fetch<CartModel>({
      method: "POST",
      endpoint: `${this.endpoint}/${cartId}/items`,
      data: { productId, quantity },
    });
    return data;
  }

  /**
   * Sets the quantity of a line.
   * @param cartId - cart id
   * @param productId - product id
   * @param quantity - new quantity
   * @returns updated cart
   */
  public async updateItem(cartId: string, productId: string, quantity: number): Promise<CartModel> {
    const { data } = await this.client.fetch<CartModel>({
      method: "PUT",
      endpoint: `${this.endpoint}/${cartId}/items/${productId}`,
      data: { quantity },
    });
    return data;
  }

  /**
   * Removes a line.
   * @param cartId - cart id
   * @param productId - product id
   * @returns updated cart
   */
  public async removeItem(cartId: string, productId: string): Promise<CartModel> {
    const { data } = await this.client.fetch<CartModel>({
      method: "DELETE",
      endpoint: `${this.endpoint}/${cartId}/items/${productId}`,
    });
    return data;
  }

  /**
   * Removes every line.
   * @param cartId - cart id
   * @returns emptied cart
   */
  public async clear(cartId: string): Promise<CartModel> {
    const { data } = await this.client.fetch<CartModel>({ method: "DELETE", endpoint: `${this.endpoint}/${cartId}/items` });
    return data;
  }
}

export const API = new CartsApi();
