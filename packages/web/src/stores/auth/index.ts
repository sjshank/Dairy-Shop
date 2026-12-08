import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import type { UserModel } from "@/resources/auth/models";

/** Session state: the JWT sent with every API request and the user it belongs to. */
export interface AuthStoreModel {
  token: string | null;
  user: UserModel | null;
  actions: {
    setSession: (token: string, user: UserModel) => void;
    setUser: (user: UserModel) => void;
    clearSession: () => void;
  };
}

/**
 * Session store persisted in localStorage so a reload keeps the user signed in. Anything in web
 * storage can be read by scripts running on the page, so the app must stay free of XSS.
 */
export const authStore = create<AuthStoreModel>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      actions: {
        setSession: (token, user) => set({ token, user }),
        setUser: (user) => set({ user }),
        clearSession: () => set({ token: null, user: null }),
      },
    }),
    {
      name: "dairy-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
);

/**
 * The signed-in user, or null when signed out.
 * @returns user
 */
export const useAuthUser = (): UserModel | null => authStore((state) => state.user);

/**
 * Whether the signed-in user is an admin. Only used to show or hide UI; the API enforces access.
 * @returns true for admins
 */
export const useIsAdmin = (): boolean => authStore((state) => state.user?.role === "ADMIN");

/**
 * Session store actions.
 * @returns actions
 */
export const useAuthActions = (): AuthStoreModel["actions"] => authStore(useShallow((state) => state.actions));
