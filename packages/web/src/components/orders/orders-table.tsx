import { Chip, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import { useRouter } from "next/router";
import { ReactNode } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { PageHeader } from "@/components/layout/page-header";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { useGraphqlOrders } from "@/resources/orders";

/**
 * Order history table; clicking a row opens the order detail page.
 * @returns orders list
 */
export const OrdersTable = (): ReactNode => {
  const router = useRouter();
  const { data: orders, isPending, isError, error, refetch } = useGraphqlOrders();

  return (
    <>
      <PageHeader title="Orders" subtitle="All submitted orders, newest first." />
      {isPending && <LoadingState label="Loading orders" />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {orders?.length === 0 && (
        <EmptyState
          title="No orders yet"
          description="Orders appear here after checkout."
          actionLabel="Start shopping"
          actionHref="/products"
        />
      )}
      {orders && orders.length > 0 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Order</TableCell>
                <TableCell>Placed</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell align="right">Items</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => (
                <TableRow
                  key={order.id}
                  hover
                  sx={{ cursor: "pointer" }}
                  onClick={() => void router.push(`/orders/detail?id=${order.id}`)}
                >
                  <TableCell sx={{ fontWeight: 600 }}>{order.orderNumber}</TableCell>
                  <TableCell>{formatDateTime(order.createdAt)}</TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell align="right">{order.itemCount}</TableCell>
                  <TableCell align="right">{formatCurrency(order.total)}</TableCell>
                  <TableCell>
                    <Chip size="small" color="success" label={order.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  );
};
