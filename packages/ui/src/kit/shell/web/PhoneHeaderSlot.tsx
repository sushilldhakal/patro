import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** The site header's slot for a page's own control on phones (the app keeps it in the top bar). */
const PHONE_SLOT_ID = "header-page-actions";
const PHONE_MQ = "(max-width: 767.98px)";

/** On phones, moves its children into the site header's right side; elsewhere renders them in place. */
export function PhoneHeaderSlot({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const mq = window.matchMedia(PHONE_MQ);
    const sync = () => setTarget(mq.matches ? document.getElementById(PHONE_SLOT_ID) : null);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return target ? createPortal(children, target) : <>{children}</>;
}
