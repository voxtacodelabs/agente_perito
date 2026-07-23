import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import type { AppRouter } from "../../../backend/src/trpc/routers/_app";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/trpc";

export const ACCESS_TOKEN_KEY = "ap_access_token";
export const REFRESH_TOKEN_KEY = "ap_refresh_token";

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}
export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}
export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}
export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export const trpc = createTRPCClient<AppRouter>({
  links: [
    httpBatchLink({
      url: API_URL,
      headers() {
        const token = getAccessToken();
        return token ? { authorization: `Bearer ${token}` } : {};
      },
    }),
  ],
});

export function isUnauthorized(err: unknown): boolean {
  return err instanceof TRPCClientError && err.data?.code === "UNAUTHORIZED";
}

/**
 * Runs a tRPC call; on UNAUTHORIZED, attempts one silent refresh using the
 * stored refresh token and retries the call once before giving up.
 */
export async function withAutoRefresh<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (!isUnauthorized(err)) throw err;

    const refreshToken = getRefreshToken();
    if (!refreshToken) throw err;

    try {
      const result = await trpc.auth.refresh.mutate({ refreshToken });
      setTokens(result.accessToken, result.refreshToken);
    } catch {
      clearTokens();
      throw err;
    }

    return fn();
  }
}
