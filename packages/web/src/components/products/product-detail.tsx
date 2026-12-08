import { ArrowBack as ArrowBackIcon, Delete as DeleteIcon, Edit as EditIcon } from "@mui/icons-material";
import { Box, Button, Chip, Divider, Paper, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/router";
import { ReactNode, useState } from "react";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { ErrorState, LoadingState } from "@/components/common/states";
import { CATEGORY_META } from "@/lib/categories";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { MAX_QUANTITY_PER_LINE } from "@/resources/carts";
import { useDeleteProduct, useProduct } from "@/resources/products";
import { useIsAdmin } from "@/stores/auth";
import { useStatusAlertActions } from "@/stores/status-alert";
import { ProductImage } from "./product-image";

/**
 * Product detail view: full information, quantity picker + add to cart, and edit/delete actions.
 * @param props - props
 * @param props.productId - product id from the route (`?id=`)
 * @returns detail view
 */
export const ProductDetail = ({ productId }: { productId: string | undefined }): ReactNode => {
  const router = useRouter();
  const { data: product, isPending, isError, error, refetch } = useProduct(productId);
  const deleteProduct = useDeleteProduct();
  const isAdmin = useIsAdmin();
  const { show } = useStatusAlertActions();
  const [quantity, setQuantity] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!productId || isPending) return <LoadingState label="Loading product" />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;

  const maxQuantity = Math.max(1, Math.min(product.stockQuantity, MAX_QUANTITY_PER_LINE));

  const handleDelete = () =>
    deleteProduct.mutate(product.id, {
      onSuccess: () => {
        show(`Deleted "${product.name}"`, "success");
        void router.push("/products");
      },
      onSettled: () => setConfirmOpen(false),
    });

  return (
    <>
      <Button component={Link} href="/products" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        Back to products
      </Button>
      <Paper sx={{ p: { xs: 2, md: 4 } }}>
        <Box sx={{ display: "grid", gap: 4, gridTemplateColumns: { xs: "1fr", md: "320px 1fr" } }}>
          <ProductImage name={product.name} category={product.category} imageUrl={product.imageUrl} height={280} />
          <Stack spacing={2}>
            <Stack direction="row" spacing={1}>
              <Chip label={`${CATEGORY_META[product.category].emoji} ${CATEGORY_META[product.category].label}`} />
              <Chip
                color={product.stockQuantity > 0 ? "success" : "error"}
                label={product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : "Out of stock"}
              />
            </Stack>
            <Typography variant="h4" component="h1">
              {product.name}
            </Typography>
            <Typography color="text.secondary">
              {product.unit} · SKU {product.sku}
            </Typography>
            <Typography variant="h4" color="primary">
              {formatCurrency(product.price)}
            </Typography>
            <Typography sx={{ whiteSpace: "pre-line" }}>{product.description || "No description."}</Typography>

            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <TextField
                type="number"
                label="Quantity"
                size="small"
                value={quantity}
                onChange={(e) => setQuantity(Math.min(maxQuantity, Math.max(1, Number(e.target.value) || 1)))}
                slotProps={{ htmlInput: { min: 1, max: maxQuantity } }}
                sx={{ width: 110 }}
                disabled={product.stockQuantity === 0}
              />
              <AddToCartButton
                productId={product.id}
                productName={product.name}
                stockQuantity={product.stockQuantity}
                quantity={quantity}
                size="large"
              />
            </Stack>

            {isAdmin && (
              <>
                <Divider />
                <Stack direction="row" spacing={1}>
                  <Button
                    component={Link}
                    href={`/products/edit?id=${product.id}`}
                    startIcon={<EditIcon />}
                    variant="outlined"
                  >
                    Edit
                  </Button>
                  <Button
                    color="error"
                    startIcon={<DeleteIcon />}
                    variant="outlined"
                    onClick={() => setConfirmOpen(true)}
                  >
                    Delete
                  </Button>
                </Stack>
              </>
            )}
            <Typography variant="caption" color="text.secondary">
              Last updated {formatDateTime(product.updatedAt)}
            </Typography>
          </Stack>
        </Box>
      </Paper>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete product?"
        message={`"${product.name}" will be removed from the catalogue and from all carts. Past orders are kept.`}
        confirmLabel="Delete"
        busy={deleteProduct.isPending}
        onConfirm={handleDelete}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
};
