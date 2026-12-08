import { ProductCategory } from "@dairy/dal/schemas";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../models/api-models.js";
import type ProductRepository from "../../repositories/product.repository.js";
import ProductService from "./product.service.js";

const now = new Date("2026-01-01T00:00:00.000Z");
const makeProduct = (overrides: Record<string, unknown> = {}) => {
  const product = {
    id: "11111111-1111-4111-8111-111111111111",
    sku: "MILK-1L",
    name: "Milk",
    description: "",
    category: ProductCategory.MILK,
    price: 1.5,
    unit: "1 L",
    stockQuantity: 10,
    imageUrl: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
  return { ...product, toDto: () => ({ ...product, createdAt: now.toISOString(), updatedAt: now.toISOString() }) };
};

describe("ProductService", () => {
  let repository: Record<string, ReturnType<typeof vi.fn>>;
  let service: ProductService;

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findBySku: vi.fn(),
      getOneByIdOrFail: vi.fn(),
      search: vi.fn(),
    };
    service = new ProductService(repository as unknown as ProductRepository);
  });

  it("creates a product when the SKU is free", async () => {
    repository.findBySku!.mockResolvedValue(null);
    repository.create!.mockResolvedValue(makeProduct());

    const dto = await service.create({
      sku: "MILK-1L",
      name: "Milk",
      description: "",
      category: ProductCategory.MILK,
      price: 1.5,
      unit: "1 L",
      stockQuantity: 10,
    });

    expect(dto.sku).toBe("MILK-1L");
    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: null }));
  });

  it("rejects duplicate SKUs with 409", async () => {
    repository.findBySku!.mockResolvedValue(makeProduct());

    await expect(
      service.create({
        sku: "MILK-1L",
        name: "Milk",
        description: "",
        category: ProductCategory.MILK,
        price: 1.5,
        unit: "1 L",
        stockQuantity: 10,
      }),
    ).rejects.toMatchObject({ statusCode: 409 } satisfies Partial<ApiError>);
  });

  it("only checks SKU uniqueness on update when the SKU changes", async () => {
    repository.getOneByIdOrFail!.mockResolvedValue(makeProduct());
    repository.update!.mockResolvedValue(makeProduct({ name: "Renamed" }));

    const dto = await service.update("11111111-1111-4111-8111-111111111111", {
      sku: "MILK-1L",
      name: "Renamed",
      description: "",
      category: ProductCategory.MILK,
      price: 1.5,
      unit: "1 L",
      stockQuantity: 10,
    });

    expect(dto.name).toBe("Renamed");
    expect(repository.findBySku).not.toHaveBeenCalled();
  });
});
