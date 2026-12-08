import "reflect-metadata";
import { DairyORM } from "@dairy/dal";
import { postRegisterDtoSchema, UserRole } from "@dairy/dal/schemas";
import { container } from "tsyringe";
import AuthService from "../services/auth/auth.service.js";
import ProductService from "../services/products/product.service.js";
import { SEED_PRODUCTS } from "./products.seed-data.js";

/**
 * Creates the first admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (no credentials live in
 * the code). Registration always creates customers, so this is the only way to get an admin.
 * Skipped when the variables are unset or the account already exists.
 */
const seedAdmin = async (): Promise<void> => {
  const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password, SEED_ADMIN_NAME: name = "Shop Admin" } = process.env;
  if (!email || !password) {
    console.log(
      JSON.stringify({ level: "info", msg: "Admin seed skipped - set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD" }),
    );
    return;
  }

  const data = postRegisterDtoSchema.parse({ name, email, password });
  const authService = container.resolve(AuthService);
  if (await authService.findByEmail(data.email)) {
    console.log(JSON.stringify({ level: "info", msg: "Seed admin exists - skipped", email: data.email }));
    return;
  }
  const admin = await authService.createAccount(data, UserRole.ADMIN);
  console.log(JSON.stringify({ level: "info", msg: "Seed admin created", id: admin.id, email: admin.email }));
};

/**
 * Seeds the catalogue and the first admin through the same DI container and services the Lambda
 * handlers use, so seed data goes through identical business rules. Idempotent: existing rows are skipped.
 */
const seed = async (): Promise<void> => {
  await DairyORM.bindContainer(container, DairyORM, { useClass: DairyORM });
  const productService = container.resolve(ProductService);

  try {
    for (const product of SEED_PRODUCTS) {
      if (await productService.findBySku(product.sku)) {
        console.log(JSON.stringify({ level: "info", msg: "Seed product exists - skipped", sku: product.sku }));
        continue;
      }
      const created = await productService.create(product);
      console.log(JSON.stringify({ level: "info", msg: "Seed product created", sku: created.sku, id: created.id }));
    }
    await seedAdmin();
  } finally {
    await container.resolve(DairyORM).destroy();
  }
};

seed().catch((error) => {
  console.error(JSON.stringify({ level: "error", msg: "Seeding failed", error: String(error) }));
  process.exit(1);
});
