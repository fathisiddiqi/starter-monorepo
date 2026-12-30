import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface AdminAuthState {
  accessToken: string | null;
  setToken: (accessToken: string) => void;
  clearTokens: () => void;
}

export const useAdminAuthStore = create<AdminAuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      setToken: (accessToken) => {
        set({ accessToken });
      },
      clearTokens: () => {
        set({ accessToken: null });
      },
    }),
    {
      name: "admin-auth-storage",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
