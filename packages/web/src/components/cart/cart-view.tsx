import { Box, Button, Divider, Paper, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { ReactNode, useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { PageHeader } from "@/components/layout/page-header";
import { useCart, useClearCart } from "@/resources/carts";
import { useCartId } from "@/stores/cart";
import { CartLine } from "./cart-line";
import { TotalsSummary } from "./totals-summary";

/**
 * Cart page body: editable lines, clear-cart action and the summary card with checkout CTA.
 * @returns cart view
 */
export const CartView = (): ReactNode => {
  const cartId = useCartId();
  const { data: cart, isPending, isError, error, refetch } = useCart();
  const clearCart = useClearCart();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const empty = (
    <EmptyState
      title="Your cart is empty"
      description="Browse the catalogue and add some fresh dairy."
      actionLabel="Browse products"
      actionHref="/products"
    />
  );

  if (!cartId) return <><PageHeader title="Cart" />{empty}</>;
  if (isPending) return <LoadingState label="Loading cart" />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;

  const hasStockIssue = cart.items.some((item) => item.quantity > item.stockQuantity);

  return (
    <>
      <PageHeader title="Cart" subtitle={`${cart.itemCount} item(s)`} />
      {cart.items.length === 0 ? (
        empty
      ) : (
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "2fr 1fr" }, alignItems: "start" }}>
          <Paper sx={{ px: 2 }}>
            {cart.items.map((item, index) => (
              <Box key={item.id}>
                {index > 0 && <Divider />}
                <CartLine cartId={cart.id} item={item} />
              </Box>
            ))}
            <Divider />
            <Stack direction="row" sx={{ justifyContent: "space-between", py: 1 }}>
              <Button component={Link} href="/products">
                Continue shopping
              </Button>
              <Button color="error" onClick={() => setConfirmOpen(true)}>
                Clear cart
              </Button>
            </Stack>
          </Paper>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Summary
            </Typography>
            <TotalsSummary {...cart} />
            <Button
              component={Link}
              href="/checkout"
              variant="contained"
              size="large"
              fullWidth
              sx={{ mt: 3 }}
              disabled={hasStockIssue}
            >
              Proceed to checkout
            </Button>
            {hasStockIssue && (
              <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                Reduce quantities that exceed available stock.
              </Typography>
            )}
          </Paper>
        </Box>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Clear cart?"
        message="All items will be removed from your cart."
        confirmLabel="Clear"
        busy={clearCart.isPending}
        onConfirm={() => clearCart.mutate(cart.id, { onSettled: () => setConfirmOpen(false) })}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
};
