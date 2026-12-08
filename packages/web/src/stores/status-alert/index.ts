import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";

export type AlertSeverity = "success" | "info" | "warning" | "error";

/** Global snackbar state (replaces the LPS `StatusAlertContext` React context). */
export interface StatusAlertStoreModel {
  open: boolean;
  message: string;
  severity: AlertSeverity;
  actions: {
    show: (message: string, severity?: AlertSeverity) => void;
    close: () => void;
  };
}

/** Snackbar store - callable from anywhere, including non-React code like the QueryClient. */
export const statusAlertStore = create<StatusAlertStoreModel>()((set) => ({
  open: false,
  message: "",
  severity: "info",
  actions: {
    show: (message, severity = "info") => set({ open: true, message, severity }),
    close: () => set({ open: false }),
  },
}));

/**
 * Snackbar state for rendering.
 * @returns open/message/severity
 */
export const useStatusAlert = (): Omit<StatusAlertStoreModel, "actions"> =>
  statusAlertStore(useShallow(({ open, message, severity }) => ({ open, message, severity })));

/**
 * Snackbar actions.
 * @returns actions
 */
export const useStatusAlertActions = (): StatusAlertStoreModel["actions"] =>
  statusAlertStore(useShallow((state) => state.actions));
