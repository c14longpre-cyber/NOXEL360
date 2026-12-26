import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type AuthProviderName =
  | "google"
  | "microsoft"
  | "facebook"
  | "apple"
  | "linkedin"
  | "github";

export type ConnectedProvider = {
  id: string;
  userId: string;
  provider: AuthProviderName;
  providerUserId: string;
  providerEmail: string | null;
  providerEmailVerified: boolean | null;
  providerDisplayName: string | null;
  providerAvatarUrl: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt: string | null;
  rawProfileJson: unknown;
  linkedAt: string;
  lastUsedAt: string | null;
};

export type AuthUser = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  /** NOXEL NEXUS : langue gardée avec le compte (null = jamais choisie). */
  preferredLanguage: string | null;
  /** NOXEL NEXUS : région gardée avec le compte (ISO alpha-2). */
  preferredRegion: string | null;
};

export type AccountPreferences = {
  language?: string | null;
  region?: string | null;
};

type AuthSessionResponse = {
  ok: boolean;
  authenticated: boolean;
  user: {
    id: string;
    emailPrimary: string | null;
    emailNormalized: string | null;
    emailVerified: boolean;
    displayName: string | null;
    avatarUrl: string | null;
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
    preferredLanguage?: string | null;
    preferredRegion?: string | null;
  } | null;
  providers?: ConnectedProvider[];
  error?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  providers: ConnectedProvider[];
  isAuthenticated: boolean;
  loading: boolean;
  loginWithProvider: (
    provider: AuthProviderName,
    intent?: "signin" | "link"
  ) => void;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  /** Garde la langue et/ou la région avec le compte (sans effet hors connexion). */
  savePreferences: (prefs: AccountPreferences) => Promise<boolean>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
  children: React.ReactNode;
};

const API_BASE = import.meta.env.VITE_API_URL;
const ENABLE_REMOTE_AUTH =
  import.meta.env.VITE_ENABLE_REMOTE_AUTH === "true";
const IS_DEV = import.meta.env.DEV;

const OAUTH_USER_STORAGE_KEY = "noxel_oauth_user";
const OAUTH_PROVIDERS_STORAGE_KEY = "noxel_oauth_providers";

function devWarn(message: string, detail?: unknown) {
  if (IS_DEV) {
    console.warn(`[AuthStore] ${message}`, detail ?? "");
  }
}

function mapBackendUser(
  user: NonNullable<AuthSessionResponse["user"]>
): AuthUser {
  return {
    id: user.id,
    email: user.emailPrimary,
    name: user.displayName,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
    preferredLanguage: user.preferredLanguage ?? null,
    preferredRegion: user.preferredRegion ?? null,
  };
}

function readStoredOAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(OAUTH_USER_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed || typeof parsed !== "object") return null;

    return parsed;
  } catch (error) {
    devWarn("Failed to read OAuth user from localStorage.", error);
    return null;
  }
}

function writeStoredOAuthUser(user: AuthUser) {
  try {
    localStorage.setItem(OAUTH_USER_STORAGE_KEY, JSON.stringify(user));
  } catch (error) {
    devWarn("Failed to store OAuth user in localStorage.", error);
  }
}

function clearStoredOAuthUser() {
  try {
    localStorage.removeItem(OAUTH_USER_STORAGE_KEY);
  } catch (error) {
    devWarn("Failed to clear OAuth user from localStorage.", error);
  }
}

function readStoredOAuthProviders(): ConnectedProvider[] {
  try {
    const raw = localStorage.getItem(OAUTH_PROVIDERS_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as ConnectedProvider[];
    if (!Array.isArray(parsed)) return [];

    return parsed;
  } catch (error) {
    devWarn("Failed to read OAuth providers from localStorage.", error);
    return [];
  }
}

function writeStoredOAuthProviders(providers: ConnectedProvider[]) {
  try {
    localStorage.setItem(
      OAUTH_PROVIDERS_STORAGE_KEY,
      JSON.stringify(providers)
    );
  } catch (error) {
    devWarn("Failed to store OAuth providers in localStorage.", error);
  }
}

function clearStoredOAuthProviders() {
  try {
    localStorage.removeItem(OAUTH_PROVIDERS_STORAGE_KEY);
  } catch (error) {
    devWarn("Failed to clear OAuth providers from localStorage.", error);
  }
}

function mergeProviders(
  baseProviders: ConnectedProvider[],
  extraProviders: ConnectedProvider[]
): ConnectedProvider[] {
  const map = new Map<string, ConnectedProvider>();

  for (const provider of baseProviders) {
    map.set(provider.provider, provider);
  }

  for (const provider of extraProviders) {
    map.set(provider.provider, provider);
  }

  return Array.from(map.values());
}

async function parseJsonResponse<T>(res: Response): Promise<T | null> {
  const contentType = res.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    return null;
  }

  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function restoreLocalAuth() {
  return {
    storedUser: readStoredOAuthUser(),
    storedProviders: readStoredOAuthProviders(),
  };
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [providers, setProviders] = useState<ConnectedProvider[]>([]);
  const [loading, setLoading] = useState(true);

  async function refreshAuth() {
    setLoading(true);

    try {
      if (!API_BASE || !ENABLE_REMOTE_AUTH) {
        const { storedUser, storedProviders } = restoreLocalAuth();
        setUser(storedUser);
        setProviders(storedProviders);
        return;
      }

      const res = await fetch(`${API_BASE}/api/auth/session`, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      if (!res.ok) {
        const { storedUser, storedProviders } = restoreLocalAuth();
        setUser(storedUser);
        setProviders(storedProviders);
        return;
      }

      const json = await parseJsonResponse<AuthSessionResponse>(res);

      if (json?.ok && json.authenticated && json.user) {
        const restoredUser = mapBackendUser(json.user);
        const backendProviders = json.providers || [];
        const localProviders = readStoredOAuthProviders();
        const mergedProviders = mergeProviders(backendProviders, localProviders);

        setUser(restoredUser);
        setProviders(mergedProviders);

        writeStoredOAuthUser(restoredUser);
        writeStoredOAuthProviders(mergedProviders);
        return;
      }

      if (json?.ok && !json.authenticated) {
        // Le serveur répond « pas connecté » (session expirée, déconnexion
        // ailleurs) : on oublie la copie locale au lieu de la réafficher.
        clearStoredOAuthUser();
        clearStoredOAuthProviders();
        setUser(null);
        setProviders([]);
        return;
      }

      const { storedUser, storedProviders } = restoreLocalAuth();
      setUser(storedUser);
      setProviders(storedProviders);
    } catch (error) {
      devWarn("refreshAuth failed, using local fallback.", error);

      const { storedUser, storedProviders } = restoreLocalAuth();
      setUser(storedUser);
      setProviders(storedProviders);
    } finally {
      setLoading(false);
    }
  }

  function loginWithProvider(
    provider: AuthProviderName,
    intent: "signin" | "link" = "signin"
  ) {
    if (!API_BASE) {
      devWarn("Missing VITE_API_URL.");
      return;
    }

    window.location.href = `${API_BASE}/api/auth/${provider}/start?intent=${intent}`;
  }

  async function logout() {
    try {
      if (API_BASE && ENABLE_REMOTE_AUTH) {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        });
      }
    } catch (error) {
      devWarn("Logout request failed.", error);
    } finally {
      clearStoredOAuthUser();
      clearStoredOAuthProviders();
      setUser(null);
      setProviders([]);
      setLoading(false);
    }
  }

  async function savePreferences(prefs: AccountPreferences): Promise<boolean> {
    if (!user || !API_BASE || !ENABLE_REMOTE_AUTH) return false;

    try {
      const res = await fetch(`${API_BASE}/api/auth/preferences`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(prefs),
      });
      const json = await parseJsonResponse<{
        ok: boolean;
        preferences?: { language: string | null; region: string | null };
      }>(res);
      if (!res.ok || !json?.ok || !json.preferences) return false;

      const saved = json.preferences;
      setUser((prev) => {
        if (!prev) return prev;
        const next = {
          ...prev,
          preferredLanguage: saved.language,
          preferredRegion: saved.region,
        };
        writeStoredOAuthUser(next);
        return next;
      });
      return true;
    } catch (error) {
      devWarn("savePreferences failed.", error);
      return false;
    }
  }

  useEffect(() => {
    void refreshAuth();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      providers,
      isAuthenticated: !!user,
      loading,
      loginWithProvider,
      logout,
      refreshAuth,
      savePreferences,
    }),
    [user, providers, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthStore(): AuthContextValue {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuthStore must be used inside <AuthProvider>");
  }

  return ctx;
}