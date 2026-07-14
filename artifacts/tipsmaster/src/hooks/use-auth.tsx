import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useGetMe, login as apiLogin, logout as apiLogout, getGetMeQueryKey, setAuthTokenGetter, type User, type LoginInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  setTokenAndUser: (token: string, user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const TOKEN_KEY = "tipsmaster_token";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const queryClient = useQueryClient();

  // Set the token getter for the API client
  useEffect(() => {
    setAuthTokenGetter(() => localStorage.getItem(TOKEN_KEY));
  }, []);

  const { data: user, isLoading, isError } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      enabled: !!token,
      retry: false,
    }
  });

  useEffect(() => {
    if (isError) {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
    }
  }, [isError]);

  const login = async (data: LoginInput) => {
    const response = await apiLogin(data);
    localStorage.setItem(TOKEN_KEY, response.token);
    setToken(response.token);
    queryClient.setQueryData(getGetMeQueryKey(), response.user);
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch (err) {
      console.error("Logout failed on server", err);
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      queryClient.setQueryData(getGetMeQueryKey(), null);
    }
  };

  const setTokenAndUser = (newToken: string, newUser: User) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    queryClient.setQueryData(getGetMeQueryKey(), newUser);
  };

  return (
    <AuthContext.Provider value={{ user: user || null, token, isLoading, login, logout, setTokenAndUser }}>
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
