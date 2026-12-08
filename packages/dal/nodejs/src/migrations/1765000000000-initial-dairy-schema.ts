import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Creates the initial dairy shop schema: products, carts, cart items, orders and order items.
 * All objects are created inside the schema configured on the DataSource (`DB_SCHEMA`, default `dairy`).
 */
export class InitialDairySchema1765000000000 implements MigrationInterface {
  public name = "InitialDairySchema1765000000000";

  /**
   * Applies the migration.
   * @param queryRunner - TypeORM query runner bound to the migration transaction
   */
  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = getSchema(queryRunner);

    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${s}"`);
    await queryRunner.query(
      `CREATE TYPE "${s}"."product_category_enum" AS ENUM ('MILK', 'CHEESE', 'YOGURT', 'BUTTER', 'CREAM', 'GHEE')`,
    );
    await queryRunner.query(`CREATE TYPE "${s}"."cart_status_enum" AS ENUM ('ACTIVE', 'CHECKED_OUT')`);
    await queryRunner.query(`CREATE TYPE "${s}"."order_status_enum" AS ENUM ('PLACED', 'CANCELLED')`);

    await queryRunner.query(`
      CREATE TABLE "${s}"."Products" (
        "Id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "Sku" varchar(32) NOT NULL,
        "Name" varchar(120) NOT NULL,
        "Description" text NOT NULL DEFAULT '',
        "Category" "${s}"."product_category_enum" NOT NULL,
        "Price" numeric(10,2) NOT NULL,
        "Unit" varchar(40) NOT NULL,
        "StockQuantity" integer NOT NULL DEFAULT 0,
        "ImageUrl" text,
        "CreatedAt" timestamptz NOT NULL DEFAULT now(),
        "UpdatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_Products" PRIMARY KEY ("Id"),
        CONSTRAINT "UQ_Products_Sku" UNIQUE ("Sku"),
        CONSTRAINT "CHK_Products_Price" CHECK ("Price" > 0),
        CONSTRAINT "CHK_Products_Stock" CHECK ("StockQuantity" >= 0)
      )`);
    await queryRunner.query(`CREATE INDEX "IDX_Products_Category" ON "${s}"."Products" ("Category")`);

    await queryRunner.query(`
      CREATE TABLE "${s}"."Carts" (
        "Id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "Status" "${s}"."cart_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "CreatedAt" timestamptz NOT NULL DEFAULT now(),
        "UpdatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_Carts" PRIMARY KEY ("Id")
      )`);

    await queryRunner.query(`
      CREATE TABLE "${s}"."CartItems" (
        "Id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "CartId" uuid NOT NULL,
        "ProductId" uuid NOT NULL,
        "Quantity" integer NOT NULL,
        "CreatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_CartItems" PRIMARY KEY ("Id"),
        CONSTRAINT "UQ_CartItems_Cart_Product" UNIQUE ("CartId", "ProductId"),
        CONSTRAINT "CHK_CartItems_Quantity" CHECK ("Quantity" > 0),
        CONSTRAINT "FK_CartItems_Cart" FOREIGN KEY ("CartId") REFERENCES "${s}"."Carts"("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_CartItems_Product" FOREIGN KEY ("ProductId") REFERENCES "${s}"."Products"("Id") ON DELETE CASCADE
      )`);

    await queryRunner.query(`
      CREATE TABLE "${s}"."Orders" (
        "Id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "OrderNumber" SERIAL NOT NULL,
        "Status" "${s}"."order_status_enum" NOT NULL DEFAULT 'PLACED',
        "CustomerName" varchar(120) NOT NULL,
        "CustomerEmail" varchar(254) NOT NULL,
        "ShippingAddress" text NOT NULL,
        "Notes" text,
        "Subtotal" numeric(12,2) NOT NULL,
        "Tax" numeric(12,2) NOT NULL,
        "Total" numeric(12,2) NOT NULL,
        "CreatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_Orders" PRIMARY KEY ("Id"),
        CONSTRAINT "UQ_Orders_OrderNumber" UNIQUE ("OrderNumber")
      )`);

    await queryRunner.query(`
      CREATE TABLE "${s}"."OrderItems" (
        "Id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "OrderId" uuid NOT NULL,
        "ProductId" uuid,
        "Sku" varchar(32) NOT NULL,
        "ProductName" varchar(120) NOT NULL,
        "Unit" varchar(40) NOT NULL,
        "UnitPrice" numeric(10,2) NOT NULL,
        "Quantity" integer NOT NULL,
        "LineTotal" numeric(12,2) NOT NULL,
        CONSTRAINT "PK_OrderItems" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_OrderItems_Order" FOREIGN KEY ("OrderId") REFERENCES "${s}"."Orders"("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_OrderItems_Product" FOREIGN KEY ("ProductId") REFERENCES "${s}"."Products"("Id") ON DELETE SET NULL
      )`);
  }

  /**
   * Reverts the migration.
   * @param queryRunner - TypeORM query runner bound to the migration transaction
   */
  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = getSchema(queryRunner);

    await queryRunner.query(`DROP TABLE "${s}"."OrderItems"`);
    await queryRunner.query(`DROP TABLE "${s}"."Orders"`);
    await queryRunner.query(`DROP TABLE "${s}"."CartItems"`);
    await queryRunner.query(`DROP TABLE "${s}"."Carts"`);
    await queryRunner.query(`DROP TABLE "${s}"."Products"`);
    await queryRunner.query(`DROP TYPE "${s}"."order_status_enum"`);
    await queryRunner.query(`DROP TYPE "${s}"."cart_status_enum"`);
    await queryRunner.query(`DROP TYPE "${s}"."product_category_enum"`);
  }
}

/**
 * Reads the target schema from the DataSource options.
 * @param queryRunner - active query runner
 * @returns schema name
 */
const getSchema = (queryRunner: QueryRunner): string =>
  (queryRunner.connection.options as { schema?: string }).schema ?? "dairy";
