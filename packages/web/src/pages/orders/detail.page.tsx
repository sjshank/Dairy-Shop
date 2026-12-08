import { useRouter } from "next/router";
import { ReactNode } from "react";
import { OrderDetail } from "@/components/orders/order-detail";
import { useRouteId } from "@/hooks/use-route-id";

/**
 * `/orders/detail?id={orderId}[&placed=1]` - order detail; shows a confirmation banner right after checkout.
 * @returns page
 */
const OrderDetailPage = (): ReactNode => {
  const orderId = useRouteId();
  const { query } = useRouter();
  return <OrderDetail orderId={orderId} justPlaced={query.placed === "1"} />;
};

export default OrderDetailPage;
