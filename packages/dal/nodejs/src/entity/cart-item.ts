import type { Relation } from "typeorm";
import { BaseEntity, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import type { Cart } from "./cart.js";
import type { Product } from "./product.js";

/** One product line inside a cart. A product appears at most once per cart. */
@Entity({ name: "CartItems" })
@Unique("UQ_CartItems_Cart_Product", ["cartId", "productId"])
export class CartItem extends BaseEntity {
  @PrimaryGeneratedColumn("uuid", { name: "Id" })
  public id: string;

  @Column({ name: "CartId", type: "uuid" })
  public cartId: string;

  @Column({ name: "ProductId", type: "uuid" })
  public productId: string;

  @Column({ name: "Quantity", type: "integer" })
  public quantity: number;

  @ManyToOne("Cart", (cart: Cart) => cart.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "CartId" })
  public cart: Relation<Cart>;

  // Deleting a product removes it from every cart.
  @ManyToOne("Product", (product: Product) => product.cartItems, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ProductId" })
  public product: Relation<Product>;

  @CreateDateColumn({ name: "CreatedAt", type: "timestamptz" })
  public createdAt: Date;
}
