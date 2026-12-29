import { createContext, useContext } from "react";
import type { SignOutOptions } from "./use-auth-session";

/** What every app's `<AuthProvider>` gives; an app adds its own extras (the phone's Face ID resume). */
export interface AuthContextBase<TUser> {
  user: TUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  loginWithFacebook: (accessToken: string) => Promise<void>;
  /** `endSession`: end it for good, never park it behind Face ID (a fresh sign-in is needed next). */
  logout: (options?: SignOutOptions) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

/** The app's auth context and its `useAuth`, which throws outside the provider. */
export function createAuthContext<T>() {
  const AuthContext = createContext<T | null>(null);
  function useAuth(): T {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
    return ctx;
  }
  return { AuthContext, useAuth };
}
