"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { MemberCapability, UserRole } from "@/lib/constants";
import type { Locale } from "@/lib/i18n/types";

export interface ClientUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  institutionScope: string;
  responderVerificationStatus: string | null;
  responderIsAvailable: boolean;
  capabilities: MemberCapability[];
  preferredLanguage: Locale;
  reducedMotion: boolean;
  soundAlertsEnabled: boolean;
  browserNotificationsEnabled: boolean;
  hasSafePin?: boolean;
  nearbyAlertsEnabled?: boolean;
}

interface AuthContextValue {
  user: ClientUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<ClientUser | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  setUser: () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: ClientUser | null };
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
