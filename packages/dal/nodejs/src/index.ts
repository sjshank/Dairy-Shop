import "reflect-metadata";
import { DataSource, DataSourceOptions, EntityTarget, ObjectLiteral, Repository } from "typeorm";
import { injectable } from "tsyringe";
import * as Entities from "./entity/tables.js";
import * as Migrations from "./migrations/index.js";
import { AsyncService } from "./utils/async-service.js";

export { AsyncService } from "./utils/async-service.js";

/**
 * Reads PostgreSQL connection settings from the environment.
 * (LPS falls back to AWS Secrets Manager here; the replica only needs env vars.)
 * @returns TypeORM DataSource options
 */
export const buildDataSourceOptions = (): DataSourceOptions => {
  const {
    DB_HOST = "localhost",
    DB_PORT = "5432",
    DB_USER,
    DB_PASS,
    DB_NAME = "dairy_shop",
    DB_SCHEMA = "dairy",
    QUERY_LOGGING,
  } = process.env;

  return {
    type: "postgres",
    host: DB_HOST,
    port: Number.parseInt(DB_PORT, 10),
    username: DB_USER,
    password: DB_PASS,
    database: DB_NAME,
    schema: DB_SCHEMA,
    ssl: false,
    synchronize: false,
    logging: QUERY_LOGGING === "true",
    entities: Object.values(Entities),
    migrations: Object.values(Migrations),
    extra: { max: 5 },
  };
};

/**
 * Application-wide TypeORM wrapper (equivalent of LPS `LegalORM`).
 * It is registered in the tsyringe container as a singleton by the `diInitializerMiddleware`
 * and injected into every repository.
 */
@injectable()
export class DairyORM extends AsyncService {
  private static _instance: DairyORM | undefined;
  private _datasource!: DataSource;

  /** Opens the connection pool the first time the service is resolved. */
  protected async init(): Promise<void> {
    await this.initialize();
    this.isInit = true;
  }

  /**
   * Returns the process-wide instance, creating and connecting it on first use.
   * Used by scripts (seed/migrations) and the local server bootstrap.
   * @returns connected ORM instance
   */
  public static async getInstance(): Promise<DairyORM> {
    if (!this._instance) {
      console.info(JSON.stringify({ level: "info", msg: "TypeORM - new instance" }));
      this._instance = new DairyORM();
      await this._instance.initialize();
      this._instance.isInit = true;
    }
    return this._instance;
  }

  /** The underlying TypeORM DataSource. */
  public get datasource(): DataSource {
    return this._datasource;
  }

  /**
   * Gets a TypeORM repository for an entity.
   * @param target - entity class
   * @returns repository bound to the shared DataSource
   */
  public getRepository<T extends ObjectLiteral>(target: EntityTarget<T>): Repository<T> {
    return this._datasource.getRepository(target);
  }

  /** Closes the connection pool (used by one-off scripts). */
  public async destroy(): Promise<void> {
    if (this._datasource?.isInitialized) await this._datasource.destroy();
    DairyORM._instance = undefined;
  }

  /** Creates and connects the DataSource. */
  private async initialize(): Promise<void> {
    if (this._datasource?.isInitialized) return;
    this._datasource = new DataSource(buildDataSourceOptions());
    await this._datasource.initialize();
  }
}
