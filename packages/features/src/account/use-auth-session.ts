/**
 * The signed-in session state shared by the website's and the app's
 * `lib/auth/AuthContext.tsx`: the user and loading flags, the epoch that stops
 * a late `apiMe()` answer restoring a session after sign-out, and every
 * sign-in / sign-out / delete flow. Token storage, the OAuth SDKs, the
 * bootstrap on launch and any on-device cache stay in each app and are passed
 * in; each app keeps its own `<AuthProvider>` and `useAuth`.
 */
import { useCallback, useMemo, useRef, useState } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { discardDeviceData, flushDeviceData } from "./device-data";

/** `endSession`: end the session for good; the app's Face ID lock must not park it to resume later. */
export type SignOutOptions = { endSession?: boolean };

/**
 * Query roots that hold one account's data (events and the private calendar feed, profiles, family
 * trees, admin). Cleared on account change, and never written to the app's disk cache.
 */
export const ACCOUNT_QUERY_ROOTS: ReadonlySet<string> = new Set([
  "events",
  "profiles",
  "milan-profiles",
  "rashifal-personal",
  "vastu-owner-nakshatra",
  "banshabali",
  "banshabali-invite",
  "admin",
  "admin-banshabali",
]);

/** Drops every cached query of the last account, so the next one (or nobody) never sees it. */
export function clearAccountQueries(client: QueryClient): void {
  const predicate = (q: { queryKey: readonly unknown[] }) => typeof q.queryKey[0] === "string" && ACCOUNT_QUERY_ROOTS.has(q.queryKey[0]);
  // Remove, never reset: a reset refetches the open screens at once, while sign-out still holds the old
  // account's tokens, and refilled the cache with that account's data.
  void client.cancelQueries({ predicate }).catch(() => {});
  client.removeQueries({ predicate });
}

/**
 * Whether going from account `prev` (undefined: nothing known yet) to `next` (null: signed out) must drop the cached
 * account data. A restored session keeps its cache; sign-out and any other account drop it.
 */
export function isAccountChange(prev: string | null | undefined, next: string | null): boolean {
  return next !== prev && !(prev === undefined && next !== null);
}

export type AuthSessionPlatform<TUser> = {
  /** Fetch the current user with the stored tokens. */
  fetchMe: () => Promise<TUser>;
  /** Whether any token is stored (no tokens means signed out without asking the server). */
  hasSession: () => boolean;
  /** Exchange credentials and store the tokens. */
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  google: (idToken: string) => Promise<void>;
  facebook: (accessToken: string) => Promise<void>;
  apple?: (identityToken: string, email?: string | null) => Promise<void>;
  /** Server sign-out plus any provider sign-out; clears the stored tokens. */
  signOut: (options?: SignOutOptions) => Promise<void>;
  /** Server account deletion; clears the stored tokens. */
  deleteAccount: () => Promise<void>;
  /** Runs when the user is dropped by logout / delete (e.g. stop provider auto-login). */
  onSignedOut?: () => void;
  /** Runs after delete, even when the server call failed (e.g. provider sign-out). */
  afterDelete?: () => Promise<void>;
  /** Runs whenever the user changes (e.g. cache it for offline launches). */
  onUser?: (user: TUser | null) => void;
  /** Runs when the signed-in account changes, sign-out included (not when the first answer restores one). */
  onAccountChange?: () => void;
  /** After a failed refresh, keep the remembered user instead of signing out. */
  keepUserOnRefreshError?: (err: unknown) => boolean;
  /** Initial loading flag (false for SSR). */
  initialLoading: boolean;
};

export function useAuthSession<TUser extends { id: string }>(platform: AuthSessionPlatform<TUser>) {
  const [user, setUserState] = useState<TUser | null>(null);
  const [loading, setLoading] = useState(platform.initialLoading);
  /** Bumped on logout so late apiMe() responses cannot restore a stale session. */
  const authEpoch = useRef(0);
  const platformRef = useRef(platform);
  platformRef.current = platform;

  /** The account the cached data belongs to; undefined until the first answer. */
  const accountId = useRef<string | null | undefined>(undefined);
  /** Sign-ins run one at a time: two at once could store one account's tokens and show the other's user. */
  const signInQueue = useRef<Promise<unknown>>(Promise.resolve());

  /** Set the signed-in user (and let the platform remember them). */
  const applyUser = useCallback((me: TUser | null) => {
    const id = me?.id ?? null;
    if (isAccountChange(accountId.current, id)) platformRef.current.onAccountChange?.();
    accountId.current = id;
    setUserState(me);
    platformRef.current.onUser?.(me);
  }, []);

  const refreshUser = useCallback(async () => {
    const p = platformRef.current;
    const epoch = authEpoch.current;
    if (!p.hasSession()) {
      applyUser(null);
      return;
    }
    try {
      const me = await p.fetchMe();
      if (epoch !== authEpoch.current) return;
      applyUser(me);
    } catch (err) {
      if (epoch !== authEpoch.current) return;
      if (p.keepUserOnRefreshError?.(err)) return;
      applyUser(null);
    }
  }, [applyUser]);

  const signInWith = useCallback(
    (exchange: () => Promise<void>) => {
      const run = async () => {
        authEpoch.current += 1;
        const epoch = authEpoch.current;
        await exchange();
        const me = await platformRef.current.fetchMe();
        if (epoch !== authEpoch.current) return;
        applyUser(me);
      };
      const next = signInQueue.current.then(run, run);
      signInQueue.current = next.catch(() => {});
      return next;
    },
    [applyUser],
  );

  const login = useCallback(
    (email: string, password: string) => signInWith(() => platformRef.current.login(email, password)),
    [signInWith],
  );
  // Signing up only mails a link: the person signs in once the link has made the account.
  const signup = useCallback((email: string, password: string) => platformRef.current.signup(email, password), []);
  const loginWithGoogle = useCallback(
    (idToken: string) => signInWith(() => platformRef.current.google(idToken)),
    [signInWith],
  );
  const loginWithFacebook = useCallback(
    (accessToken: string) => signInWith(() => platformRef.current.facebook(accessToken)),
    [signInWith],
  );
  const loginWithApple = useCallback(
    (identityToken: string, email?: string | null) =>
      signInWith(async () => {
        await platformRef.current.apple?.(identityToken, email);
      }),
    [signInWith],
  );

  const logout = useCallback(async (options?: SignOutOptions) => {
    // Changes still waiting go up with this account's tokens first: sign-out drops every device copy.
    await flushDeviceData(accountId.current ?? null);
    authEpoch.current += 1;
    platformRef.current.onSignedOut?.();
    applyUser(null);
    await platformRef.current.signOut(options);
  }, [applyUser]);

  const deleteAccount = useCallback(async () => {
    authEpoch.current += 1;
    platformRef.current.onSignedOut?.();
    try {
      await platformRef.current.deleteAccount();
    } catch (err) {
      // 403: the server wants a fresh sign-in first. Nothing was deleted; the caller signs out.
      if ((err as { status?: unknown } | null)?.status === 403) throw err;
      applyUser(null);
      await platformRef.current.afterDelete?.();
      throw err;
    }
    // Deleted: nothing of the account is parked on this device for a sign-in that cannot come.
    if (accountId.current) discardDeviceData(accountId.current);
    applyUser(null);
    await platformRef.current.afterDelete?.();
  }, [applyUser]);

  return useMemo(
    () => ({
      user,
      loading,
      setLoading,
      applyUser,
      isAuthenticated: user !== null,
      refreshUser,
      login,
      signup,
      loginWithGoogle,
      loginWithFacebook,
      loginWithApple,
      logout,
      deleteAccount,
    }),
    [user, loading, applyUser, refreshUser, login, signup, loginWithGoogle, loginWithFacebook, loginWithApple, logout, deleteAccount],
  );
}
