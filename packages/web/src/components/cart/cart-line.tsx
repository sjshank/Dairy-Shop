import { Add as AddIcon, Delete as DeleteIcon, Remove as RemoveIcon } from "@mui/icons-material";
import { Box, IconButton, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { ReactNode } from "react";
import { ProductImage } from "@/components/products/product-image";
import { formatCurrency } from "@/lib/format";
import { CartItemModel, MAX_QUANTITY_PER_LINE, useRemoveCartItem, useUpdateCartItem } from "@/resources/carts";

/**
 * One cart line with +/- quantity controls and a remove button.
 * @param props - props
 * @param props.cartId - cart id
 * @param props.item - cart line
 * @returns cart line row
 */
export const CartLine = ({ cartId, item }: { cartId: string; item: CartItemModel }): ReactNode => {
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const busy = updateItem.isPending || removeItem.isPending;
  const maxQuantity = Math.min(item.stockQuantity, MAX_QUANTITY_PER_LINE);

  const setQuantity = (quantity: number) => updateItem.mutate({ cartId, productId: item.productId, quantity });

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center", py: 2, opacity: busy ? 0.6 : 1 }}>
      <Box sx={{ width: 72, flexShrink: 0 }}>
        <ProductImage name={item.productName} category={item.category} imageUrl={item.imageUrl} height={72} />
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography
          component={Link}
          href={`/products/detail?id=${item.productId}`}
          sx={{ fontWeight: 600, color: "text.primary", textDecoration: "none" }}
        >
          {item.productName}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {item.unit} · {formatCurrency(item.unitPrice)} each
        </Typography>
        {item.quantity > item.stockQuantity && (
          <Typography variant="body2" color="error">
            Only {item.stockQuantity} in stock
          </Typography>
        )}
      </Box>
      <Stack direction="row" sx={{ alignItems: "center" }}>
        <IconButton
          aria-label={`Decrease ${item.productName}`}
          disabled={busy || item.quantity <= 1}
          onClick={() => setQuantity(item.quantity - 1)}
        >
          <RemoveIcon />
        </IconButton>
        <Typography sx={{ minWidth: 28, textAlign: "center" }} aria-label="Quantity">
          {item.quantity}
        </Typography>
        <IconButton
          aria-label={`Increase ${item.productName}`}
          disabled={busy || item.quantity >= maxQuantity}
          onClick={() => setQuantity(item.quantity + 1)}
        >
          <AddIcon />
        </IconButton>
      </Stack>
      <Typography sx={{ width: 90, textAlign: "right", fontWeight: 600 }}>{formatCurrency(item.lineTotal)}</Typography>
      <IconButton
        aria-label={`Remove ${item.productName}`}
        color="error"
        disabled={busy}
        onClick={() => removeItem.mutate({ cartId, productId: item.productId })}
      >
        <DeleteIcon />
      </IconButton>
    </Stack>
  );
};
