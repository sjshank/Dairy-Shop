import type { Relation } from "typeorm";
import { BaseEntity, Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { ProductCategory } from "../schemas/enums.js";
import type { ProductDto } from "../schemas/product.js";
import type { CartItem } from "./cart-item.js";
import { numericTransformer } from "./utils/numeric-transformer.js";

/** A dairy product that can be listed, edited, added to carts and ordered. */
@Entity({ name: "Products" })
export class Product extends BaseEntity {
  @PrimaryGeneratedColumn("uuid", { name: "Id" })
  public id: string;

  @Column({ name: "Sku", type: "varchar", length: 32, unique: true })
  public sku: string;

  @Column({ name: "Name", type: "varchar", length: 120 })
  public name: string;

  @Column({ name: "Description", type: "text", default: "" })
  public description: string;

  @Column({ name: "Category", type: "enum", enum: ProductCategory, enumName: "product_category_enum" })
  public category: ProductCategory;

  @Column({ name: "Price", type: "numeric", precision: 10, scale: 2, transformer: numericTransformer })
  public price: number;

  @Column({ name: "Unit", type: "varchar", length: 40 })
  public unit: string;

  @Column({ name: "StockQuantity", type: "integer", default: 0 })
  public stockQuantity: number;

  @Column({ name: "ImageUrl", type: "text", nullable: true })
  public imageUrl: string | null;

  @OneToMany("CartItem", (item: CartItem) => item.product)
  public cartItems: Relation<CartItem[]>;

  @CreateDateColumn({ name: "CreatedAt", type: "timestamptz" })
  public createdAt: Date;

  @UpdateDateColumn({ name: "UpdatedAt", type: "timestamptz" })
  public updatedAt: Date;

  /**
   * Maps the entity to its API representation.
   * @returns product DTO
   */
  public toDto(): ProductDto {
    return {
      id: this.id,
      sku: this.sku,
      name: this.name,
      description: this.description,
      category: this.category,
      price: this.price,
      unit: this.unit,
      stockQuantity: this.stockQuantity,
      imageUrl: this.imageUrl ?? null,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
