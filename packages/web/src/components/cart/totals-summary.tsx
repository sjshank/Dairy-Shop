import { Divider, Stack, Typography } from "@mui/material";
import { ReactNode } from "react";
import { formatCurrency } from "@/lib/format";

interface TotalsSummaryProps {
  itemCount: number;
  subtotal: number;
  tax: number;
  total: number;
}

/**
 * Subtotal / tax / total breakdown shared by the cart, checkout and order pages.
 * @param props - totals (computed by the backend)
 * @returns totals block
 */
export const TotalsSummary = ({ itemCount, subtotal, tax, total }: TotalsSummaryProps): ReactNode => (
  <Stack spacing={1}>
    <Stack direction="row" sx={{ justifyContent: "space-between" }}>
      <Typography color="text.secondary">Subtotal ({itemCount} items)</Typography>
      <Typography>{formatCurrency(subtotal)}</Typography>
    </Stack>
    <Stack direction="row" sx={{ justifyContent: "space-between" }}>
      <Typography color="text.secondary">Tax (5%)</Typography>
      <Typography>{formatCurrency(tax)}</Typography>
    </Stack>
    <Divider />
    <Stack direction="row" sx={{ justifyContent: "space-between" }}>
      <Typography variant="h6">Total</Typography>
      <Typography variant="h6">{formatCurrency(total)}</Typography>
    </Stack>
  </Stack>
);
