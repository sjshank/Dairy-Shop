import "reflect-metadata";
import { DataSource } from "typeorm";
import { buildDataSourceOptions } from "./index.js";

/** DataSource used by the TypeORM CLI (`migration:show`, `migration:generate`). */
export default new DataSource(buildDataSourceOptions());
