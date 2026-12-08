import { useRouter } from "next/router";
import { ReactNode } from "react";
import { ErrorState, LoadingState } from "@/components/common/states";
import { PageHeader } from "@/components/layout/page-header";
import { ProductForm } from "@/components/products/product-form";
import { useRouteId } from "@/hooks/use-route-id";
import { useProduct, useUpdateProduct } from "@/resources/products";
import { useStatusAlertActions } from "@/stores/status-alert";

/**
 * `/products/edit?id={productId}` - edit product form, pre-filled from the product query.
 * @returns page
 */
const EditProductPage = (): ReactNode => {
  const router = useRouter();
  const productId = useRouteId();
  const { data: product, isPending, isError, error, refetch } = useProduct(productId);
  const updateProduct = useUpdateProduct();
  const { show } = useStatusAlertActions();

  if (!productId || isPending) return <LoadingState label="Loading product" />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;

  return (
    <>
      <PageHeader title="Edit product" subtitle={product.name} />
      <ProductForm
        key={product.id}
        initialValue={product}
        submitLabel="Save changes"
        busy={updateProduct.isPending}
        serverError={updateProduct.error}
        onCancel={() => router.back()}
        onSubmit={(changes) =>
          updateProduct.mutate(
            { id: product.id, product: changes },
            {
              onSuccess: (updated) => {
                show(`Saved "${updated.name}"`, "success");
                void router.push(`/products/detail?id=${updated.id}`);
              },
            },
          )
        }
      />
    </>
  );
};

export default EditProductPage;
