import { switchedOff } from "@vedic-patro/api-client";

/** Set `localStorage.sky_local = "off"` to turn the local sky off in one browser. */
export function skyLocalEnabled(): boolean {
  try {
    return !switchedOff(localStorage.getItem("sky_local"));
  } catch {
    return true;
  }
}
