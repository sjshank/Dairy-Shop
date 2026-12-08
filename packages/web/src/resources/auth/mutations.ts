import { QueryClient, useMutation, UseMutationResult, useQueryClient } from "@tanstack/react-query";
import { authStore } from "@/stores/auth";
import { API } from "./api";
import { authKeys } from "./defaults";
import { AuthModel, LoginModel, RegisterModel } from "./models";

/**
 * Stores the token and user. The route guard then sends the user on to where they were headed.
 * @param queryClient - query client (seeds the `me` cache so no extra request is needed)
 * @param auth - token and user from the API
 */
const startSession = (queryClient: QueryClient, { token, user }: AuthModel): void => {
  authStore.getState().actions.setSession(token, user);
  queryClient.setQueryData(authKeys.me(), user);
};

/**
 * Signs in. The form shows errors itself, so the global error toast is silenced.
 * @returns mutation
 */
export const useLogin = (): UseMutationResult<AuthModel, Error, LoginModel> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["auth", "login"],
    mutationFn: (credentials: LoginModel) => API.login(credentials),
    meta: { resource: "session", action: "sign in", silent: true },
    onSuccess: (auth) => startSession(queryClient, auth),
  });
};

/**
 * Creates an account and signs in.
 * @returns mutation
 */
export const useRegister = (): UseMutationResult<AuthModel, Error, RegisterModel> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["auth", "register"],
    mutationFn: (account: RegisterModel) => API.register(account),
    meta: { resource: "account", action: "create", silent: true },
    onSuccess: (auth) => startSession(queryClient, auth),
  });
};
