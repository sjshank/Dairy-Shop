import type { Relation } from "typeorm";
import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import type { OrderItemDto } from "../schemas/order.js";
import type { Order } from "./order.js";
import type { Product } from "./product.js";
import { numericTransformer } from "./utils/numeric-transformer.js";

/** Snapshot of a product line at the time the order was placed. */
@Entity({ name: "OrderItems" })
export class OrderItem extends BaseEntity {
  @PrimaryGeneratedColumn("uuid", { name: "Id" })
  public id: string;

  @Column({ name: "OrderId", type: "uuid" })
  public orderId: string;

  // Nullable so order history survives product deletion.
  @Column({ name: "ProductId", type: "uuid", nullable: true })
  public productId: string | null;

  @Column({ name: "Sku", type: "varchar", length: 32 })
  public sku: string;

  @Column({ name: "ProductName", type: "varchar", length: 120 })
  public productName: string;

  @Column({ name: "Unit", type: "varchar", length: 40 })
  public unit: string;

  @Column({ name: "UnitPrice", type: "numeric", precision: 10, scale: 2, transformer: numericTransformer })
  public unitPrice: number;

  @Column({ name: "Quantity", type: "integer" })
  public quantity: number;

  @Column({ name: "LineTotal", type: "numeric", precision: 12, scale: 2, transformer: numericTransformer })
  public lineTotal: number;

  @ManyToOne("Order", (order: Order) => order.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "OrderId" })
  public order: Relation<Order>;

  @ManyToOne("Product", { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "ProductId" })
  public product: Relation<Product> | null;

  /**
   * Maps the entity to its API representation.
   * @returns order item DTO
   */
  public toDto(): OrderItemDto {
    return {
      id: this.id,
      productId: this.productId ?? null,
      sku: this.sku,
      productName: this.productName,
      unit: this.unit,
      unitPrice: this.unitPrice,
      quantity: this.quantity,
      lineTotal: this.lineTotal,
    };
  }
}
