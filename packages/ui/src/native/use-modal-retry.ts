import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

/** No onShow this long after asking: iOS refused the modal. */
const RETRY_MS = 1000;

/**
 * iOS refuses a modal presented while another one is still up or closing, yet React Native counts it
 * as shown: its full-screen host stays in the page, invisible, and takes every tap, so the app looks
 * frozen (seen after sign-in, when the Face ID offer opened over the closing sign-in dialog). When no
 * onShow comes back in time the modal is mounted afresh (`key`), which asks iOS again.
 */
export function useModalRetry(visible: boolean): { key: number; onShow: () => void } {
  const [attempt, setAttempt] = useState(0);
  const shown = useRef(false);
  useEffect(() => {
    if (!visible || Platform.OS !== "ios") return;
    shown.current = false;
    const id = setTimeout(() => {
      if (!shown.current) setAttempt((a) => a + 1);
    }, RETRY_MS);
    return () => clearTimeout(id);
  }, [visible, attempt]);
  return {
    key: attempt,
    onShow: () => {
      shown.current = true;
    },
  };
}
