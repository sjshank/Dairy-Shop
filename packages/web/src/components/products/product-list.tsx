import { Add as AddIcon } from "@mui/icons-material";
import { Box, Button, LinearProgress } from "@mui/material";
import Link from "next/link";
import { ReactNode } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { PageHeader } from "@/components/layout/page-header";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useGraphqlProducts } from "@/resources/products";
import { useIsAdmin } from "@/stores/auth";
import { useProductFilters } from "@/stores/product-filters";
import { ProductCard } from "./product-card";
import { ProductFilters } from "./product-filters";

/**
 * Product list view: filters (zustand) -> debounced query (TanStack) -> responsive card grid.
 * @returns product list
 */
export const ProductList = (): ReactNode => {
  const filters = useProductFilters();
  const debouncedFilters = useDebouncedValue(filters);
  const { data: products, isPending, isFetching, isError, error, refetch } = useGraphqlProducts(debouncedFilters);
  const isAdmin = useIsAdmin();

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Fresh dairy, delivered."
        actions={
          isAdmin && (
            <Button component={Link} href="/products/new" variant="contained" startIcon={<AddIcon />}>
              Add product
            </Button>
          )
        }
      />
      <ProductFilters />
      <Box sx={{ height: 4, mb: 1 }}>{isFetching && !isPending && <LinearProgress />}</Box>

      {isPending && <LoadingState label="Loading products" />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {products && products.length === 0 && (
        <EmptyState
          title="No products found"
          description={isAdmin ? "Try a different search or add a new product." : "Try a different search."}
          actionLabel={isAdmin ? "Add product" : undefined}
          actionHref={isAdmin ? "/products/new" : undefined}
        />
      )}
      {products && products.length > 0 && (
        <Box
          sx={{
            display: "grid",
            gap: 3,
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)", lg: "repeat(4, 1fr)" },
          }}
        >
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </Box>
      )}
    </>
  );
};
