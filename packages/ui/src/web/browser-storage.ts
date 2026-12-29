// localStorage that never throws, for the website and the app's web build. Safe on a phone or the server (no window).
export const isBrowser = typeof window !== "undefined";

// Storage throws when site data is blocked (SecurityError) or full (QuotaExceededError): treat both as "nothing stored".
export function getLocalStorageItem(key: string): string | null {
  if (!isBrowser) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setLocalStorageItem(key: string, value: string): void {
  if (!isBrowser) return;
  try {
    localStorage.setItem(key, value);
  } catch {
    /* not saved: the page still works for this visit */
  }
}

export function removeLocalStorageItem(key: string): void {
  if (!isBrowser) return;
  try {
    localStorage.removeItem(key);
  } catch {
    /* nothing to remove */
  }
}
