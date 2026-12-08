import { useRouter } from "next/router";
import { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ProductForm } from "@/components/products/product-form";
import { defaultProduct, useCreateProduct } from "@/resources/products";
import { useStatusAlertActions } from "@/stores/status-alert";

/**
 * `/products/new` - add product form.
 * @returns page
 */
const NewProductPage = (): ReactNode => {
  const router = useRouter();
  const createProduct = useCreateProduct();
  const { show } = useStatusAlertActions();

  return (
    <>
      <PageHeader title="Add product" />
      <ProductForm
        initialValue={defaultProduct}
        submitLabel="Create product"
        busy={createProduct.isPending}
        serverError={createProduct.error}
        onCancel={() => router.back()}
        onSubmit={(product) =>
          createProduct.mutate(product, {
            onSuccess: (created) => {
              show(`Created "${created.name}"`, "success");
              void router.push(`/products/detail?id=${created.id}`);
            },
          })
        }
      />
    </>
  );
};

export default NewProductPage;
