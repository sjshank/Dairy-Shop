import { Alert, Snackbar } from "@mui/material";
import { ReactNode } from "react";
import { useStatusAlert, useStatusAlertActions } from "@/stores/status-alert";

/**
 * Global snackbar driven by the status-alert zustand store.
 * @returns snackbar
 */
export const StatusAlert = (): ReactNode => {
  const { open, message, severity } = useStatusAlert();
  const { close } = useStatusAlertActions();

  return (
    <Snackbar
      open={open}
      autoHideDuration={6000}
      onClose={close}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
    >
      <Alert onClose={close} severity={severity} variant="filled" sx={{ width: "100%" }}>
        {message}
      </Alert>
    </Snackbar>
  );
};
