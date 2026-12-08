import type { Relation } from "typeorm";
import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  Generated,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { OrderStatus } from "../schemas/enums.js";
import type { OrderDto } from "../schemas/order.js";
import type { OrderItem } from "./order-item.js";
import type { User } from "./user.js";
import { numericTransformer } from "./utils/numeric-transformer.js";

/** A submitted order. Totals are frozen at submission time. */
@Entity({ name: "Orders" })
export class Order extends BaseEntity {
  @PrimaryGeneratedColumn("uuid", { name: "Id" })
  public id: string;

  @Column({ name: "OrderNumber", type: "integer", unique: true })
  @Generated("increment")
  public orderNumber: number;

  @Column({
    name: "Status",
    type: "enum",
    enum: OrderStatus,
    enumName: "order_status_enum",
    default: OrderStatus.PLACED,
  })
  public status: OrderStatus;

  // Null for orders placed before accounts existed, or after the owner was deleted.
  @Column({ name: "UserId", type: "uuid", nullable: true })
  public userId: string | null;

  @ManyToOne("User", { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "UserId" })
  public user: Relation<User>;

  @Column({ name: "CustomerName", type: "varchar", length: 120 })
  public customerName: string;

  @Column({ name: "CustomerEmail", type: "varchar", length: 254 })
  public customerEmail: string;

  @Column({ name: "ShippingAddress", type: "text" })
  public shippingAddress: string;

  @Column({ name: "Notes", type: "text", nullable: true })
  public notes: string | null;

  @Column({ name: "Subtotal", type: "numeric", precision: 12, scale: 2, transformer: numericTransformer })
  public subtotal: number;

  @Column({ name: "Tax", type: "numeric", precision: 12, scale: 2, transformer: numericTransformer })
  public tax: number;

  @Column({ name: "Total", type: "numeric", precision: 12, scale: 2, transformer: numericTransformer })
  public total: number;

  @OneToMany("OrderItem", (item: OrderItem) => item.order, { cascade: ["insert"] })
  public items: Relation<OrderItem[]>;

  @CreateDateColumn({ name: "CreatedAt", type: "timestamptz" })
  public createdAt: Date;

  /**
   * Maps the entity (with `items` loaded) to its API representation.
   * @returns order DTO
   */
  public toDto(): OrderDto {
    const items = (this.items ?? []).map((item) => item.toDto());
    return {
      id: this.id,
      orderNumber: `ORD-${String(this.orderNumber).padStart(6, "0")}`,
      status: this.status,
      customerName: this.customerName,
      customerEmail: this.customerEmail,
      shippingAddress: this.shippingAddress,
      notes: this.notes ?? null,
      items,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: this.subtotal,
      tax: this.tax,
      total: this.total,
      createdAt: this.createdAt.toISOString(),
    };
  }
}
