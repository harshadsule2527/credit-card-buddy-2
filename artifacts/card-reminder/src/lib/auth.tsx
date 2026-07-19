import { createContext, useContext, type ReactNode } from "react";
import { useGetCurrentUser, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import type { CurrentUser } from "@workspace/api-client-react/api.schemas";

interface AuthState {
  user: CurrentUser | null;
  isLoading: boolean;
}

const AuthContext = createContext<AuthState>({ user: null, isLoading: true });

/**
 * Provides the current authenticated user to the app. Backed by GET /api/auth/me,
 * which returns 401 when there is no valid session — treated here as "logged out"
 * rather than an error.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = useGetCurrentUser({
    query: {
      queryKey: getGetCurrentUserQueryKey(),
      retry: false,
      staleTime: 5 * 60 * 1000,
    },
  });

  return (
    <AuthContext.Provider value={{ user: data ?? null, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

/** Redirect the browser to the server-side Google OAuth entry point. */
export function login(): void {
  window.location.href = "/api/auth/google";
}

/** Log out via the API, then hard-reload to reset all client state. */
export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  window.location.href = "/login";
}
