/**
 * Metadata attached to every mutation (`useMutation({ meta })`). The global MutationCache in
 * `components/query-client` uses it to build user-facing error messages.
 */
export interface MutationMeta extends Record<string, unknown> {
  resource: string;
  action: string;
  /** When true, the global error toast is suppressed (the component handles the error itself). */
  silent?: boolean;
}

// Types `useMutation({ meta })` and `mutation.meta` across the app.
declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: MutationMeta;
  }
}
