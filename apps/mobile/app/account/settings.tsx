import { Redirect } from "expo-router";

/** Old link: the settings are on the profile page now. */
export default function SettingsRedirect() {
  return <Redirect href={"/account"} />;
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
