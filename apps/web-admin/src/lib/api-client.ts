import axios, { type AxiosError } from "axios";
import { publicEnv } from "@/lib/public-env";
import { useAdminAuthStore } from "@/store/admin-auth";

const API_ERROR_TEXT = {
  server: "Terjadi kesalahan pada server. Coba lagi nanti.",
  noResponse: "Tidak dapat terhubung ke server. Periksa koneksi internetmu.",
};

export const API_URL = publicEnv.apiUrl;

export type ApiProblem = {
  path: (string | number)[];
  message: string;
  code?: string;
};

const toProblems = (items: unknown): ApiProblem[] =>
  Array.isArray(items)
    ? items.filter(
        (item): item is ApiProblem =>
          Array.isArray(item?.path) && typeof item?.message === "string",
      )
    : [];

export class ApiError extends Error {
  constructor(
    public status: number,
    public message: string,
    public code?: string,
    public problems: ApiProblem[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const accessToken = useAdminAuthStore.getState().accessToken;
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (
    error: AxiosError<{
      message?: string;
      error?: string;
      err?: string;
      items?: unknown;
    }>,
  ) => {
    let errorMessage = API_ERROR_TEXT.server;
    if (error.response) {
      const errorData = error.response.data;
      errorMessage =
        errorData?.message || errorData?.error || error.message || errorMessage;
      if (error.response.status === 401) {
        useAdminAuthStore.getState().clearTokens();
      }
      throw new ApiError(
        error.response.status,
        errorMessage,
        errorData?.err,
        toProblems(errorData?.items),
      );
    } else if (error.request) {
      errorMessage = API_ERROR_TEXT.noResponse;
      throw new ApiError(0, errorMessage);
    } else {
      errorMessage = error.message;
      throw new ApiError(0, errorMessage);
    }
  },
);
