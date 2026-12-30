import { useMutation, useQuery } from "@tanstack/react-query";
import { authService } from "@/services/auth";
import { useAuthStore } from "@/store/auth";

export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
};

export const useGetMeQuery = () => {
  const accessToken = useAuthStore((state) => state.accessToken);
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: authService.me,
    enabled: !!accessToken,
    meta: { silentError: true },
  });
};

export const useLoginMutation = () => {
  const setToken = useAuthStore((state) => state.setToken);
  return useMutation({
    mutationFn: authService.login,
    meta: { silentError: true },
    onSuccess: (session) => {
      setToken(session.token);
    },
  });
};

export const useRegisterMutation = () => {
  const setToken = useAuthStore((state) => state.setToken);
  return useMutation({
    mutationFn: authService.register,
    meta: { silentError: true },
    onSuccess: (session) => {
      setToken(session.token);
    },
  });
};

export const useLogoutMutation = () => {
  const clearTokens = useAuthStore((state) => state.clearTokens);
  return useMutation({
    mutationFn: authService.logout,
    onSettled: () => {
      clearTokens();
    },
  });
};
