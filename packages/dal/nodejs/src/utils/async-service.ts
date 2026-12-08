import "reflect-metadata";
import { ClassProvider, DependencyContainer, InjectionToken, Lifecycle, RegistrationOptions } from "tsyringe";

/**
 * Base class for singletons that need asynchronous initialisation (e.g. opening a DB pool)
 * before they can be resolved from the tsyringe container.
 */
export abstract class AsyncService {
  protected isInit = false;

  /**
   * Registers the service as a singleton (once) and awaits its `init()` hook.
   * @param container - tsyringe container to register into
   * @param token - injection token (usually the class itself)
   * @param provider - class provider used to build the instance
   * @param options - extra tsyringe registration options
   */
  public static async bindContainer(
    container: DependencyContainer,
    token: InjectionToken,
    provider: ClassProvider<AsyncService>,
    options?: RegistrationOptions,
  ): Promise<void> {
    if (!container.isRegistered(token)) {
      container.register(token, provider, { ...options, lifecycle: Lifecycle.Singleton });
    }
    const service = container.resolve<AsyncService>(token);
    if (!service.isInit) {
      await service.init();
    }
  }

  /** Async initialisation hook - override in subclasses. */
  protected async init(): Promise<void> {}
}
