import { beforeEach, describe, expect, it, vi } from "vitest";

const { search, getOne, getOrders, getOrder } = vi.hoisted(() => ({
  search: vi.fn(),
  getOne: vi.fn(),
  getOrders: vi.fn(),
  getOrder: vi.fn(),
}));

vi.mock("@dairy/lib/services", () => ({
  ProductService: class {
    public search = search;
    public getOne = getOne;
  },
  OrderService: class {
    public getAll = getOrders;
    public getOne = getOrder;
  },
}));

import { graphqlHandler } from "../index";

const query = `
  query Products($params: ProductParams) {
    products(params: $params) { id name }
  }
`;

const execute = async (variables: Record<string, unknown> = {}, operation = query) => {
  const response = await graphqlHandler.fetch("http://localhost:4000/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: operation, variables }),
  });
  return response.json();
};

describe("GraphQL products", () => {
  beforeEach(() => {
    search.mockReset();
    getOne.mockReset();
    search.mockResolvedValue([{ id: "product-1", name: "Milk" }]);
  });

  describe("GraphQL product", () => {
    const productQuery = `query Product($id: ID!) { product(id: $id) { id name } }`;
    const id = "11111111-1111-4111-8111-111111111111";

    beforeEach(() => {
      getOne.mockReset();
    });

    it("returns the requested product", async () => {
      getOne.mockResolvedValue({ id, name: "Milk" });

      expect(await execute({ id }, productQuery)).toEqual({ data: { product: { id, name: "Milk" } } });
      expect(getOne).toHaveBeenCalledWith(id);
    });

    it("rejects an invalid product ID before calling the service", async () => {
      expect(await execute({ id: "invalid" }, productQuery)).toMatchObject({
        data: { product: null },
        errors: [{ message: "Invalid product ID", extensions: { code: "BAD_USER_INPUT" } }],
      });
      expect(getOne).not.toHaveBeenCalled();
    });

    it("masks unexpected service errors", async () => {
      getOne.mockRejectedValue(new Error("database details"));

      expect(await execute({ id }, productQuery)).toMatchObject({
        data: { product: null },
        errors: [{ message: "Unexpected error.", extensions: { code: "INTERNAL_SERVER_ERROR" } }],
      });
    });
  });

  it("normalizes filters and returns products", async () => {
    const result = await execute({ params: { search: " milk ", category: "MILK" } });

    expect(result).toEqual({ data: { products: [{ id: "product-1", name: "Milk" }] } });
    expect(search).toHaveBeenCalledWith({ search: "milk", category: "MILK" });
  });

  it.each([{}, { params: null }])("accepts omitted or null params: %j", async (variables) => {
    expect(await execute(variables)).toEqual({ data: { products: [{ id: "product-1", name: "Milk" }] } });
    expect(search).toHaveBeenCalledWith({});
  });

  it.each([{ search: null }, { category: null }, { search: "x".repeat(101) }])(
    "returns an input error for invalid filters: %j",
    async (params) => {
      const result = await execute({ params });

      expect(result).toMatchObject({
        data: null,
        errors: [{ message: "Invalid product filters", extensions: { code: "BAD_USER_INPUT" } }],
      });
      expect(search).not.toHaveBeenCalled();
    },
  );

  it("masks unexpected service errors", async () => {
    search.mockRejectedValue(new Error("database details"));

    const result = await execute();

    expect(result).toMatchObject({
      data: null,
      errors: [{ message: "Unexpected error.", extensions: { code: "INTERNAL_SERVER_ERROR" } }],
    });
  });

  it.each([
    ["{ orders { id } }", null],
    ['{ order(id: "11111111-1111-4111-8111-111111111111") { id } }', { order: null }],
  ])("rejects an unauthenticated order query: %s", async (operation, data) => {
    const result = await execute({}, operation);

    expect(result).toMatchObject({
      data,
      errors: [{ message: "Authentication required", extensions: { code: "UNAUTHENTICATED" } }],
    });
    expect(getOrders).not.toHaveBeenCalled();
    expect(getOrder).not.toHaveBeenCalled();
  });
});
