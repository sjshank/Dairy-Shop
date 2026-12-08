import { ReactNode } from "react";
import { ProductDetail } from "@/components/products/product-detail";
import { useRouteId } from "@/hooks/use-route-id";

/**
 * `/products/detail?id={productId}` - product detail view.
 * @returns page
 */
const ProductDetailPage = (): ReactNode => {
  const productId = useRouteId();
  return <ProductDetail key={productId} productId={productId} />;
};

export default ProductDetailPage;
