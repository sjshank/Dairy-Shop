import { Alert, AlertTitle, Box, Button, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { ReactNode } from "react";

/**
 * Centered spinner for loading states.
 * @param props - props
 * @param props.label - accessible label
 * @returns loader
 */
export const LoadingState = ({ label = "Loading" }: { label?: string }): ReactNode => (
  <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
    <CircularProgress aria-label={label} />
  </Box>
);

/**
 * Error panel with an optional retry action.
 * @param props - props
 * @param props.error - error to show
 * @param props.onRetry - retry callback
 * @returns error alert
 */
export const ErrorState = ({ error, onRetry }: { error: Error | null; onRetry?: () => void }): ReactNode => (
  <Alert
    severity="error"
    action={
      onRetry && (
        <Button color="inherit" size="small" onClick={onRetry}>
          Retry
        </Button>
      )
    }
  >
    <AlertTitle>Something went wrong</AlertTitle>
    {error?.message ?? "Unknown error"}
  </Alert>
);

/**
 * Empty-state panel with an optional call to action.
 * @param props - props
 * @param props.title - headline
 * @param props.description - supporting text
 * @param props.actionLabel - CTA label
 * @param props.actionHref - CTA link
 * @returns empty state
 */
export const EmptyState = ({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
}): ReactNode => (
  <Paper sx={{ p: 6, textAlign: "center" }}>
    <Stack spacing={1.5} sx={{ alignItems: "center" }}>
      <Typography variant="h6">{title}</Typography>
      {description && <Typography color="text.secondary">{description}</Typography>}
      {actionLabel && actionHref && (
        <Button component={Link} href={actionHref} variant="contained">
          {actionLabel}
        </Button>
      )}
    </Stack>
  </Paper>
);
