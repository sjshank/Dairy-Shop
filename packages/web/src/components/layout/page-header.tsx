import { Typography, Box, Stack } from "@mui/material";
import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

/**
 * Standard page title row with optional subtitle and right-aligned actions.
 * @param props - header props
 * @returns header
 */
export const PageHeader = ({ title, subtitle, actions }: PageHeaderProps): ReactNode => (
  <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3, justifyContent: "space-between", alignItems: { sm: "center" } }}>
    <Box>
      <Typography variant="h4" component="h1">
        {title}
      </Typography>
      {subtitle && <Typography color="text.secondary">{subtitle}</Typography>}
    </Box>
    {actions && <Stack direction="row" spacing={1}>{actions}</Stack>}
  </Stack>
);
