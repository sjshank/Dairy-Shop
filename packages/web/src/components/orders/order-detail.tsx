import { ArrowBack as ArrowBackIcon } from "@mui/icons-material";
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { ReactNode } from "react";
import { TotalsSummary } from "@/components/cart/totals-summary";
import { ErrorState, LoadingState } from "@/components/common/states";
import { PageHeader } from "@/components/layout/page-header";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { useOrder } from "@/resources/orders";

interface OrderDetailProps {
  orderId: string | undefined;
  justPlaced: boolean;
}

/**
 * Order detail / confirmation view (line snapshot, totals and delivery details).
 * @param props - props
 * @returns order detail
 */
export const OrderDetail = ({ orderId, justPlaced }: OrderDetailProps): ReactNode => {
  const { data: order, isPending, isError, error, refetch } = useOrder(orderId);

  if (!orderId || isPending) return <LoadingState label="Loading order" />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;

  return (
    <>
      <Button component={Link} href="/orders" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        All orders
      </Button>
      {justPlaced && (
        <Alert severity="success" sx={{ mb: 3 }}>
          <AlertTitle>Thank you, {order.customerName}!</AlertTitle>
          Your order {order.orderNumber} has been placed. A confirmation would be sent to {order.customerEmail}.
        </Alert>
      )}
      <PageHeader title={`Order ${order.orderNumber}`} subtitle={`Placed ${formatDateTime(order.createdAt)} · ${order.status}`} />
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "2fr 1fr" }, alignItems: "start" }}>
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell align="right">Unit price</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">Line total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {order.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }}>{item.productName}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.unit} · {item.sku}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">{formatCurrency(item.unitPrice)}</TableCell>
                  <TableCell align="right">{item.quantity}</TableCell>
                  <TableCell align="right">{formatCurrency(item.lineTotal)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
        <Stack spacing={3}>
          <Paper sx={{ p: 3 }}>
            <TotalsSummary {...order} />
          </Paper>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Delivery
            </Typography>
            <Typography>{order.customerName}</Typography>
            <Typography color="text.secondary">{order.customerEmail}</Typography>
            <Typography sx={{ whiteSpace: "pre-line", mt: 1 }}>{order.shippingAddress}</Typography>
            {order.notes && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Notes: {order.notes}
              </Typography>
            )}
          </Paper>
          {justPlaced && (
            <Button component={Link} href="/products" variant="contained">
              Continue shopping
            </Button>
          )}
        </Stack>
      </Box>
    </>
  );
};
