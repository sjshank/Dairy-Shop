import { DairyORM } from "@dairy/dal";
import type middy from "@middy/core";
import "reflect-metadata";
import { container } from "tsyringe";
import type { DairyRequest } from "./utils.js";

/**
 * Bootstraps the tsyringe container for the invocation:
 * registers and connects the `DairyORM` singleton, then exposes the container on `event.container`
 * so handlers can `container.resolve(SomeService)`.
 * @returns middy middleware
 */
const diInitializerMiddleware = (): middy.MiddlewareObj => {
  const before = async (request: DairyRequest): Promise<void> => {
    try {
      await DairyORM.bindContainer(container, DairyORM, { useClass: DairyORM });
      request.event.container = container;
    } catch (err) {
      throw new Error(`Couldn't initialize some dependency: ${err}`, { cause: err });
    }
  };

  return { before } as middy.MiddlewareObj;
};

export default diInitializerMiddleware;
