import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Adds accounts: a `Users` table plus a nullable `UserId` owner on carts and orders.
 * The owner column is nullable so rows created before accounts existed stay valid; the API only
 * returns rows owned by the caller, so those legacy rows are simply no longer reachable.
 */
export class AddUsersAndOwnership1765100000000 implements MigrationInterface {
  public name = "AddUsersAndOwnership1765100000000";

  /**
   * Applies the migration.
   * @param queryRunner - TypeORM query runner bound to the migration transaction
   */
  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = getSchema(queryRunner);

    await queryRunner.query(`CREATE TYPE "${s}"."user_role_enum" AS ENUM ('ADMIN', 'CUSTOMER')`);
    await queryRunner.query(`
      CREATE TABLE "${s}"."Users" (
        "Id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "Email" varchar(254) NOT NULL,
        "Name" varchar(120) NOT NULL,
        "PasswordHash" varchar(255) NOT NULL,
        "Role" "${s}"."user_role_enum" NOT NULL DEFAULT 'CUSTOMER',
        "CreatedAt" timestamptz NOT NULL DEFAULT now(),
        "UpdatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_Users" PRIMARY KEY ("Id"),
        CONSTRAINT "UQ_Users_Email" UNIQUE ("Email")
      )`);

    await queryRunner.query(`ALTER TABLE "${s}"."Carts" ADD COLUMN "UserId" uuid`);
    await queryRunner.query(
      `ALTER TABLE "${s}"."Carts" ADD CONSTRAINT "FK_Carts_User" FOREIGN KEY ("UserId") REFERENCES "${s}"."Users"("Id") ON DELETE CASCADE`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_Carts_UserId" ON "${s}"."Carts" ("UserId")`);

    await queryRunner.query(`ALTER TABLE "${s}"."Orders" ADD COLUMN "UserId" uuid`);
    await queryRunner.query(
      `ALTER TABLE "${s}"."Orders" ADD CONSTRAINT "FK_Orders_User" FOREIGN KEY ("UserId") REFERENCES "${s}"."Users"("Id") ON DELETE SET NULL`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_Orders_UserId" ON "${s}"."Orders" ("UserId")`);
  }

  /**
   * Reverts the migration.
   * @param queryRunner - TypeORM query runner bound to the migration transaction
   */
  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = getSchema(queryRunner);

    await queryRunner.query(`DROP INDEX "${s}"."IDX_Orders_UserId"`);
    await queryRunner.query(`ALTER TABLE "${s}"."Orders" DROP CONSTRAINT "FK_Orders_User"`);
    await queryRunner.query(`ALTER TABLE "${s}"."Orders" DROP COLUMN "UserId"`);
    await queryRunner.query(`DROP INDEX "${s}"."IDX_Carts_UserId"`);
    await queryRunner.query(`ALTER TABLE "${s}"."Carts" DROP CONSTRAINT "FK_Carts_User"`);
    await queryRunner.query(`ALTER TABLE "${s}"."Carts" DROP COLUMN "UserId"`);
    await queryRunner.query(`DROP TABLE "${s}"."Users"`);
    await queryRunner.query(`DROP TYPE "${s}"."user_role_enum"`);
  }
}

/**
 * Reads the target schema from the DataSource options.
 * @param queryRunner - active query runner
 * @returns schema name
 */
const getSchema = (queryRunner: QueryRunner): string =>
  (queryRunner.connection.options as { schema?: string }).schema ?? "dairy";
