/* eslint-disable react-refresh/only-export-components */
/* eslint-disable react-hooks/set-state-in-effect */
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { User, UserRole } from "@/types";
import { apiClient, TOKEN_STORAGE_KEY, unwrapItem } from "@/lib/apiClient";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  hasPermission: (requiredRoles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const USER_STORAGE_KEY = "asset_user";

interface LoginResponse {
  token?: string;
  accessToken?: string;
  jwt?: string;
  user?: User;
  data?: { token?: string; user?: User };
}

function extractToken(payload: LoginResponse): string | undefined {
  return (
    payload.token || payload.accessToken || payload.jwt || payload.data?.token
  );
}

function extractUser(payload: LoginResponse): User | undefined {
  return payload.user || payload.data?.user;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session from storage, then validate with /auth/me
  useEffect(() => {
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!token) {
      setIsLoading(false);
      return;
    }

    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    }

    // Refresh user from backend in background
    apiClient
      .get("/auth/me")
      .then((res) => {
        const fresh = unwrapItem<User>(res.data);
        if (fresh) {
          setUser(fresh);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(fresh));
        }
      })
      .catch(() => {
        // Token invalid – clear
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<LoginResponse>("/auth/login", {
        email,
        password,
      });
      const payload = res.data;
      const token = extractToken(payload);
      let loggedInUser = extractUser(payload);

      if (!token) {
        setIsLoading(false);
        return {
          success: false,
          error: "Login failed: no token returned by server",
        };
      }

      localStorage.setItem(TOKEN_STORAGE_KEY, token);

      // Fetch current user if not included in login response
      if (!loggedInUser) {
        const me = await apiClient.get("/auth/me");
        loggedInUser = unwrapItem<User>(me.data);
      }

      if (loggedInUser) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedInUser));
        setUser(loggedInUser);
      }

      setIsLoading(false);
      return { success: true };
    } catch (err) {
      setIsLoading(false);
      const error = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Invalid email or password";
      return { success: false, error: message };
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }, []);

  const hasPermission = useCallback(
    (requiredRoles: UserRole[]) => {
      if (!user) return false;
      return requiredRoles.includes(user.role);
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
