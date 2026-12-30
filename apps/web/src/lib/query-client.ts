import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const UNKNOWN_ERROR = "Terjadi kesalahan. Coba lagi nanti.";
const MAX_RETRIES = 3;

// `silent`: the caller shows the reason itself, so no toast.
const showError = (error: any, silent = false) => {
  if (silent) return;

  const status = error?.status || 0;
  if (status >= 500) {
    toast.error(UNKNOWN_ERROR);
  } else {
    toast.error(error?.message || UNKNOWN_ERROR);
  }
};

export const shouldRetryQuery = (failureCount: number, _error: Error) =>
  failureCount < MAX_RETRIES;

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: shouldRetryQuery,
    },
  },
  // A query or mutation that shows its own error on the page sets
  // `meta.silentError`, so the same reason is not also shown as a toast.
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) =>
      showError(error, !!mutation.meta?.silentError),
  }),
  queryCache: new QueryCache({
    onError: (error, query) => showError(error, !!query.meta?.silentError),
  }),
});
