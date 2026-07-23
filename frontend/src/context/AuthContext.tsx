import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { trpc, setTokens, clearTokens, getAccessToken, withAutoRefresh } from "../lib/trpc";

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  plan: "free" | "pro" | "enterprise";
  planStatus?: string;
  role?: "user" | "admin";
}

interface AuthContextValue {
  user: CurrentUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    if (!getAccessToken()) {
      setUser(null);
      return;
    }
    try {
      const me = await withAutoRefresh(() => trpc.auth.me.query());
      setUser(me);
    } catch {
      clearTokens();
      setUser(null);
    }
  }

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(email: string, password: string) {
    const result = await trpc.auth.login.mutate({ email, password });
    setTokens(result.accessToken, result.refreshToken);
    setUser(result.user);
  }

  async function signup(name: string, email: string, password: string) {
    const result = await trpc.auth.signup.mutate({ name, email, password });
    setTokens(result.accessToken, result.refreshToken);
    setUser(result.user);
  }

  async function logout() {
    try {
      await withAutoRefresh(() => trpc.auth.logout.mutate());
    } catch {
      // best-effort — clear local state regardless
    }
    clearTokens();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
