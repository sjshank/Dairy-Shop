import { useRouter } from "next/router";
import { ReactNode, useEffect } from "react";
import { LoadingState } from "@/components/common/states";

/**
 * `/` - redirects to the product list.
 * @returns loader while redirecting
 */
const HomePage = (): ReactNode => {
  const router = useRouter();

  useEffect(() => {
    void router.replace("/products");
  }, [router]);

  return <LoadingState label="Redirecting" />;
};

export default HomePage;
