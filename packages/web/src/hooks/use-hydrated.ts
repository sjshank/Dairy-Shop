import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * True once running in the browser after hydration. The app renders client-only content behind this
 * so persisted zustand state (localStorage/sessionStorage) never causes hydration mismatches.
 * @returns whether the component is hydrated on the client
 */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
