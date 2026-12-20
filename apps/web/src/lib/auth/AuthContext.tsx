import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  clearAccountQueries,
  createAuthContext,
  settleDeviceData,
  type AuthContextBase,
  type DeviceOwnerStore,
  useAuthSession,
} from "@vedic-patro/features/account";
import {
  apiDeleteAccount,
  apiFacebook,
  apiGoogle,
  apiLogin,
  apiLogout,
  apiMe,
  apiSignup,
  tokenStore,
  type AuthUser,
} from "./client";
import { getLocalStorageItem, isBrowser, removeLocalStorageItem, setLocalStorageItem } from "@vedic-patro/ui/browser-storage";
// Every list kept in this browser registers itself with settleDeviceData at import, so all are known
// before the first account answer, whether or not their page has been opened.
import "@/lib/watchlist";
import "@/lib/guest-events";
import "@/lib/sky3d/sky-bookmarks";
import "@/lib/places-device";

/** The account this browser's lists belong to (features/account/device-data.ts). */
const DATA_OWNER_KEY = "vp:data-owner";
const dataOwner: DeviceOwnerStore = {
  get: () => getLocalStorageItem(DATA_OWNER_KEY),
  set: (owner) => (owner === null ? removeLocalStorageItem(DATA_OWNER_KEY) : setLocalStorageItem(DATA_OWNER_KEY, owner)),
  parked: {
    get: (id) => getLocalStorageItem(`vp:parked:${id}`),
    set: (id, value) => (value === null ? removeLocalStorageItem(`vp:parked:${id}`) : setLocalStorageItem(`vp:parked:${id}`, value)),
  },
};
import {
  clearFacebookAutoLoginSkip,
  facebookLogout,
  skipFacebookAutoLogin,
} from "./facebook-sdk";
import { consumeGoogleRedirect } from "./google-redirect";

type AuthContextValue = AuthContextBase<AuthUser>;

const { AuthContext, useAuth } = createAuthContext<AuthContextValue>();
export { useAuth };

export function AuthProvider({ children, ssr = false }: { children: ReactNode; ssr?: boolean }) {
  const queryClient = useQueryClient();
  const session = useAuthSession<AuthUser>({
    onAccountChange: () => clearAccountQueries(queryClient),
    initialLoading: !ssr && isBrowser,
    fetchMe: apiMe,
    hasSession: () => Boolean(tokenStore.access || tokenStore.refresh),
    login: async (email, password) => tokenStore.set(await apiLogin(email, password)),
    signup: async (email, password) => tokenStore.set(await apiSignup(email, password)),
    google: async (idToken) => tokenStore.set(await apiGoogle(idToken)),
    facebook: async (accessToken) => {
      clearFacebookAutoLoginSkip();
      tokenStore.set(await apiFacebook(accessToken));
    },
    signOut: async () => {
      await Promise.all([apiLogout(), facebookLogout()]);
    },
    deleteAccount: apiDeleteAccount,
    // Runs before the list syncs see the new account: another account's copies in this browser go first.
    onUser: (me) => void settleDeviceData(me?.id ?? null, dataOwner),
    onSignedOut: skipFacebookAutoLogin,
    afterDelete: facebookLogout,
  });
  const { refreshUser, setLoading } = session;

  // Bootstrap: complete a pending Google redirect sign-in, else restore any
  // stored session. Both run on first mount only.
  useEffect(() => {
    if (ssr) return;

    const result = consumeGoogleRedirect();
    if (result) {
      const finish = async () => {
        if (result.idToken) {
          try {
            tokenStore.set(await apiGoogle(result.idToken));
          } catch {
            /* fall through — user lands signed-out on the return page */
          }
        }
        // Full navigation back to where sign-in started; the reload re-bootstraps
        // from the freshly stored tokens (and keeps the router state consistent).
        window.location.replace(result.returnTo || "/");
      };
      void finish();
      return;
    }

    void refreshUser().finally(() => setLoading(false));
  }, [refreshUser, setLoading, ssr]);

  // Keep tabs in sync when a session changes elsewhere.
  useEffect(() => {
    if (ssr) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === "dhakalPatroAccessToken" || e.key === "dhakalPatroRefreshToken") {
        void refreshUser();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshUser, ssr]);

  const value: AuthContextValue = {
    user: session.user,
    loading: session.loading,
    isAuthenticated: session.isAuthenticated,
    login: session.login,
    signup: session.signup,
    loginWithGoogle: session.loginWithGoogle,
    loginWithFacebook: session.loginWithFacebook,
    logout: session.logout,
    deleteAccount: session.deleteAccount,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

