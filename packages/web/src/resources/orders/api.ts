import { BaseApi } from "@/resources/base";
import { OrderModel, PlaceOrderModel } from "./models";

/** REST client for `/orders` (list, detail and create are inherited from `BaseApi`). */
class OrdersApi extends BaseApi<OrderModel, PlaceOrderModel> {
  public constructor() {
    super("/orders");
  }
}

export const API = new OrdersApi();
