import "reflect-metadata";
import { DairyORM } from "../index.js";

/**
 * Runs pending migrations (or reverts the last one when called with `--revert`).
 * The schema is created up-front because TypeORM stores its `migrations` table inside it.
 */
const runMigrations = async (): Promise<void> => {
  const revert = process.argv.includes("--revert");
  const orm = await DairyORM.getInstance();
  const { datasource } = orm;
  const schema = (datasource.options as { schema?: string }).schema ?? "dairy";

  try {
    await datasource.query(`CREATE SCHEMA IF NOT EXISTS "${schema.replaceAll('"', "")}"`);
    if (revert) {
      await datasource.undoLastMigration({ transaction: "each" });
      console.log(JSON.stringify({ level: "info", msg: "Reverted last migration" }));
    } else {
      const applied = await datasource.runMigrations({ transaction: "each" });
      console.log(
        JSON.stringify({ level: "info", msg: "Migrations complete", applied: applied.map((m) => m.name) }),
      );
    }
  } finally {
    await orm.destroy();
  }
};

runMigrations().catch((error) => {
  console.error(JSON.stringify({ level: "error", msg: "Migration failed", error: String(error) }));
  process.exit(1);
});
