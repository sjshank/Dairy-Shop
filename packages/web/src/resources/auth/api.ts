import { API_BASE_URL } from "@/resources/base";
import FetchClient from "@/resources/base/fetch-client";
import { AuthModel, LoginModel, RegisterModel, UserModel } from "./models";

/** REST client for `/auth` (not a CRUD collection, so it does not extend `BaseApi`). */
class AuthApi {
  private client = new FetchClient(API_BASE_URL);
  private endpoint = "/auth";

  /**
   * Creates a customer account and signs in.
   * @param account - name, email and password
   * @returns JWT and user
   */
  public async register(account: RegisterModel): Promise<AuthModel> {
    const { data } = await this.client.fetch<AuthModel>({
      method: "POST",
      endpoint: `${this.endpoint}/register`,
      data: account,
    });
    return data;
  }

  /**
   * Signs in with email and password.
   * @param credentials - email and password
   * @returns JWT and user
   */
  public async login(credentials: LoginModel): Promise<AuthModel> {
    const { data } = await this.client.fetch<AuthModel>({
      method: "POST",
      endpoint: `${this.endpoint}/login`,
      data: credentials,
    });
    return data;
  }

  /**
   * Gets the user the stored token belongs to.
   * @returns current user
   */
  public async me(): Promise<UserModel> {
    const { data } = await this.client.fetch<UserModel>({ endpoint: `${this.endpoint}/me` });
    return data;
  }
}

export const API = new AuthApi();
