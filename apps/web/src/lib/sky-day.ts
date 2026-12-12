/** Set `localStorage.sky_local = "off"` to turn the local sky off in one browser. */
export function skyLocalEnabled(): boolean {
  try {
    return localStorage.getItem("sky_local") !== "off";
  } catch {
    return true;
  }
}
