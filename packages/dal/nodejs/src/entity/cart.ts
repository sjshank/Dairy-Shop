import type { Relation } from "typeorm";
import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { CartStatus } from "../schemas/enums.js";
import type { CartItem } from "./cart-item.js";
import type { User } from "./user.js";

/**
 * A user's shopping cart. The browser keeps the cart id (see the web `cart` zustand store)
 * while line items and totals live in PostgreSQL. Only the owner can read or change it.
 */
@Entity({ name: "Carts" })
export class Cart extends BaseEntity {
  @PrimaryGeneratedColumn("uuid", { name: "Id" })
  public id: string;

  @Column({ name: "Status", type: "enum", enum: CartStatus, enumName: "cart_status_enum", default: CartStatus.ACTIVE })
  public status: CartStatus;

  // Null only for carts created before accounts existed; those are unreachable through the API.
  @Column({ name: "UserId", type: "uuid", nullable: true })
  public userId: string | null;

  @ManyToOne("User", { onDelete: "CASCADE", nullable: true })
  @JoinColumn({ name: "UserId" })
  public user: Relation<User>;

  @OneToMany("CartItem", (item: CartItem) => item.cart)
  public items: Relation<CartItem[]>;

  @CreateDateColumn({ name: "CreatedAt", type: "timestamptz" })
  public createdAt: Date;

  @UpdateDateColumn({ name: "UpdatedAt", type: "timestamptz" })
  public updatedAt: Date;
}
