import { api } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api";

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthSession {
  token: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  // The workspace made for the account at register.
  tenantName: string;
  email: string;
  password: string;
}

const PATH = "/api/v1/auth";

export const authService = {
  register: async (data: RegisterPayload): Promise<AuthSession> => {
    const response = await api.post<ApiResponse<AuthSession>>(
      `${PATH}/register`,
      data,
    );
    return response.data.data;
  },
  login: async (data: LoginPayload): Promise<AuthSession> => {
    const response = await api.post<ApiResponse<AuthSession>>(
      `${PATH}/login`,
      data,
    );
    return response.data.data;
  },
  me: async (): Promise<User> => {
    const response = await api.get<ApiResponse<User>>(`${PATH}/me`);
    return response.data.data;
  },
  logout: async (): Promise<void> => {
    await api.post<ApiResponse<null>>(`${PATH}/logout`);
  },
};
