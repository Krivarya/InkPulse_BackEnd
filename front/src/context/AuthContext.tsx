// Глобальный контекст авторизации.
// Оберните <App> в <AuthProvider> — и любой компонент сможет получить
// текущего пользователя через useAuth().

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { TokenStore, apiGetMe, apiLogout, apiRefresh, type UserDto } from "../api/api";

interface AuthContextValue {
  user: UserDto | null;
  isLoading: boolean;
  login: (user: UserDto, access: string, refresh?: string) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(TokenStore.getUser());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (TokenStore.getAccess()) {
      apiGetMe()
        .then((u) => {
          setUser(u);
          TokenStore.setUser(u);
        })
        .catch(() => {
          TokenStore.clear();
          setUser(null);
        })
        .finally(() => setIsLoading(false));
    } else {
      // Если открыли новую вкладку (sessionStorage пуст), пробуем обновиться по HttpOnly refresh cookie
      apiRefresh()
        .then((res) => {
          setUser(res.user);
        })
        .catch(() => {
          TokenStore.clear();
          setUser(null);
        })
        .finally(() => setIsLoading(false));
    }
  }, []);

  const login = (u: UserDto, access: string, refresh?: string) => {
    TokenStore.set(access, refresh);
    TokenStore.setUser(u);
    setUser(u);
  };

  const logout = () => {
    apiLogout().catch(() => {});
    TokenStore.clear();
    setUser(null);
  };

  const refreshUser = async () => {
    const u = await apiGetMe();
    setUser(u);
    TokenStore.setUser(u);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
