import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { useEffect } from "react";
import { authStore } from "@/stores/auth";
import { API } from "./api";
import { authKeys } from "./defaults";
import { UserModel } from "./models";

/**
 * Checks the stored token with `GET /auth/me` and keeps the stored user fresh. An expired or
 * revoked token comes back as 401, which the QueryClient turns into a sign-out.
 * @returns query result (idle when signed out)
 */
export const useCurrentUser = (): UseQueryResult<UserModel> => {
  const token = authStore((state) => state.token);
  const query = useQuery({
    queryKey: authKeys.me(),
    queryFn: () => API.me(),
    enabled: !!token,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const { data } = query;
  useEffect(() => {
    if (data) authStore.getState().actions.setUser(data);
  }, [data]);

  return query;
};
