import { AddShoppingCart as AddShoppingCartIcon } from "@mui/icons-material";
import { Button, ButtonProps } from "@mui/material";
import { useRouter } from "next/router";
import { ReactNode } from "react";
import { loginUrl } from "@/lib/routes";
import { useAddToCart } from "@/resources/carts";
import { useAuthUser } from "@/stores/auth";
import { useStatusAlertActions } from "@/stores/status-alert";

interface AddToCartButtonProps extends Omit<ButtonProps, "onClick"> {
  productId: string;
  productName: string;
  stockQuantity: number;
  quantity?: number;
}

/**
 * Adds a product to the cart and confirms with a snackbar. Disabled when out of stock.
 * Signed-out visitors are sent to sign in first and come back to this page afterwards.
 * @param props - button props
 * @returns button
 */
export const AddToCartButton = ({
  productId,
  productName,
  stockQuantity,
  quantity = 1,
  ...buttonProps
}: AddToCartButtonProps): ReactNode => {
  const { mutate, isPending } = useAddToCart();
  const { show } = useStatusAlertActions();
  const router = useRouter();
  const user = useAuthUser();
  const outOfStock = stockQuantity <= 0;

  const handleClick = () => {
    if (!user) {
      void router.push(loginUrl(router.asPath));
      return;
    }
    mutate({ productId, quantity }, { onSuccess: () => show(`Added ${quantity} × ${productName} to cart`, "success") });
  };

  return (
    <Button
      variant="contained"
      startIcon={<AddShoppingCartIcon />}
      disabled={outOfStock || isPending}
      onClick={handleClick}
      {...buttonProps}
    >
      {outOfStock ? "Out of stock" : isPending ? "Adding..." : "Add to cart"}
    </Button>
  );
};
