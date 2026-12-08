import { Alert, Box, Button, Divider, Paper, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, ReactNode, useState } from "react";
import { TotalsSummary } from "@/components/cart/totals-summary";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { PageHeader } from "@/components/layout/page-header";
import { formatCurrency } from "@/lib/format";
import { ApiRequestError } from "@/resources/base";
import { useCart } from "@/resources/carts";
import { StockShortageModel, usePlaceOrder } from "@/resources/orders";
import { CheckoutFormModel, useCheckoutActions, useCheckoutForm } from "@/stores/checkout";

type CheckoutErrors = Partial<Record<keyof CheckoutFormModel, string>>;

/**
 * Validates the checkout form (mirrors the backend `postOrderDtoSchema`).
 * @param form - form values
 * @returns errors keyed by field
 */
export const validateCheckout = (form: CheckoutFormModel): CheckoutErrors => {
  const errors: CheckoutErrors = {};
  if (form.customerName.trim().length < 2) errors.customerName = "Please enter your full name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail.trim())) errors.customerEmail = "Enter a valid email";
  if (form.shippingAddress.trim().length < 5) errors.shippingAddress = "Enter a delivery address";
  return errors;
};

/**
 * Checkout page body: read-only order summary + customer form (draft kept in zustand) + submit.
 * On success the user is sent to the order confirmation page.
 * @returns checkout view
 */
export const CheckoutView = (): ReactNode => {
  const router = useRouter();
  const { data: cart, isPending, isError, error, refetch, fetchStatus } = useCart();
  const form = useCheckoutForm();
  const { updateField } = useCheckoutActions();
  const placeOrder = usePlaceOrder();
  const [errors, setErrors] = useState<CheckoutErrors>({});

  if (placeOrder.isSuccess) return <LoadingState label="Opening your order" />;
  if (isPending && fetchStatus === "fetching") return <LoadingState label="Loading cart" />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!cart || cart.items.length === 0) {
    return (
      <>
        <PageHeader title="Checkout" />
        <EmptyState title="Nothing to check out" actionLabel="Browse products" actionHref="/products" />
      </>
    );
  }

  const submitError = placeOrder.error instanceof ApiRequestError ? placeOrder.error : null;
  const shortages = (submitError?.errorDetails as { shortages?: StockShortageModel[] } | undefined)?.shortages ?? [];

  const handleChange = (field: keyof CheckoutFormModel) => (e: React.ChangeEvent<HTMLInputElement>) => {
    updateField(field, e.target.value);
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validateCheckout(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    placeOrder.mutate(
      {
        cartId: cart.id,
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        shippingAddress: form.shippingAddress.trim(),
        notes: form.notes.trim() || undefined,
      },
      { onSuccess: (order) => void router.replace(`/orders/detail?id=${order.id}&placed=1`) },
    );
  };

  return (
    <>
      <PageHeader title="Checkout" subtitle="Review your order and enter delivery details." />
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "3fr 2fr" }, alignItems: "start" }}>
        <Paper component="form" noValidate onSubmit={handleSubmit} sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h6">Delivery details</Typography>
            {submitError && (
              <Alert severity="error">
                {submitError.message}
                {shortages.map((s) => (
                  <div key={s.productId}>
                    {s.productName}: requested {s.requested}, available {s.available}
                  </div>
                ))}
              </Alert>
            )}
            <TextField
              label="Full name"
              required
              value={form.customerName}
              onChange={handleChange("customerName")}
              error={!!errors.customerName}
              helperText={errors.customerName}
              slotProps={{ htmlInput: { maxLength: 120 } }}
            />
            <TextField
              label="Email"
              type="email"
              required
              value={form.customerEmail}
              onChange={handleChange("customerEmail")}
              error={!!errors.customerEmail}
              helperText={errors.customerEmail}
              slotProps={{ htmlInput: { maxLength: 254 } }}
            />
            <TextField
              label="Shipping address"
              required
              multiline
              minRows={2}
              value={form.shippingAddress}
              onChange={handleChange("shippingAddress")}
              error={!!errors.shippingAddress}
              helperText={errors.shippingAddress}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
            <TextField
              label="Delivery notes (optional)"
              multiline
              minRows={2}
              value={form.notes}
              onChange={handleChange("notes")}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
            <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between" }}>
              <Button component={Link} href="/cart" disabled={placeOrder.isPending}>
                Back to cart
              </Button>
              <Button type="submit" variant="contained" size="large" disabled={placeOrder.isPending}>
                {placeOrder.isPending ? "Placing order..." : `Place order · ${formatCurrency(cart.total)}`}
              </Button>
            </Stack>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Order summary
          </Typography>
          <Stack spacing={1} sx={{ mb: 2 }}>
            {cart.items.map((item) => (
              <Stack key={item.id} direction="row" sx={{ justifyContent: "space-between" }}>
                <Typography variant="body2">
                  {item.quantity} × {item.productName} <Typography component="span" variant="caption" color="text.secondary">({item.unit})</Typography>
                </Typography>
                <Typography variant="body2">{formatCurrency(item.lineTotal)}</Typography>
              </Stack>
            ))}
          </Stack>
          <Divider sx={{ mb: 2 }} />
          <TotalsSummary {...cart} />
        </Paper>
      </Box>
    </>
  );
};
