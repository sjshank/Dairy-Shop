import pg from "pg";

/**
 * Creates the application database (DB_NAME) if it does not exist yet.
 * Connects to the default `postgres` maintenance database with the configured credentials,
 * so the DB user needs the CREATEDB privilege (the docker compose user has it).
 */
const createDatabase = async (): Promise<void> => {
  const { DB_HOST, DB_PORT = "5432", DB_USER, DB_PASS, DB_NAME = "dairy_shop" } = process.env;
  if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) throw new Error(`Invalid DB_NAME "${DB_NAME}"`);

  const client = new pg.Client({
    host: DB_HOST,
    port: Number.parseInt(DB_PORT, 10),
    user: DB_USER,
    password: DB_PASS,
    database: "postgres",
  });
  await client.connect();
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [DB_NAME]);
    if (rowCount) {
      console.log(JSON.stringify({ level: "info", msg: "Database already exists", database: DB_NAME }));
      return;
    }
    // Identifiers cannot be parameterised; DB_NAME is validated above.
    await client.query(`CREATE DATABASE "${DB_NAME}"`);
    console.log(JSON.stringify({ level: "info", msg: "Database created", database: DB_NAME }));
  } finally {
    await client.end();
  }
};

createDatabase().catch((error) => {
  console.error(JSON.stringify({ level: "error", msg: "Database creation failed", error: String(error) }));
  process.exit(1);
});
