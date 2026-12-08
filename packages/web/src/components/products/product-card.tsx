import { Card, CardActionArea, CardActions, CardContent, Chip, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { ReactNode } from "react";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { CATEGORY_META } from "@/lib/categories";
import { formatCurrency } from "@/lib/format";
import { ProductModel } from "@/resources/products";
import { ProductImage } from "./product-image";

/**
 * Product tile in the list view: image, name, price, stock and add-to-cart.
 * @param props - props
 * @param props.product - product to render
 * @returns card
 */
export const ProductCard = ({ product }: { product: ProductModel }): ReactNode => {
  const lowStock = product.stockQuantity > 0 && product.stockQuantity <= 10;

  return (
    <Card sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <CardActionArea component={Link} href={`/products/detail?id=${product.id}`} sx={{ flexGrow: 1 }}>
        <ProductImage name={product.name} category={product.category} imageUrl={product.imageUrl} height={140} />
        <CardContent>
          <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
            <Chip size="small" label={CATEGORY_META[product.category].label} />
            {product.stockQuantity === 0 && <Chip size="small" color="error" label="Out of stock" />}
            {lowStock && <Chip size="small" color="warning" label={`Only ${product.stockQuantity} left`} />}
          </Stack>
          <Typography variant="h6" component="h2" gutterBottom>
            {product.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {product.unit} · SKU {product.sku}
          </Typography>
          <Typography variant="h6" color="primary" sx={{ mt: 1 }}>
            {formatCurrency(product.price)}
          </Typography>
        </CardContent>
      </CardActionArea>
      <CardActions sx={{ px: 2, pb: 2 }}>
        <AddToCartButton
          fullWidth
          productId={product.id}
          productName={product.name}
          stockQuantity={product.stockQuantity}
        />
      </CardActions>
    </Card>
  );
};
