import { Redirect } from "expo-router";

/** Old link: language and calendar are in the side menu now; this opens Settings. */
export default function LanguageRedirect() {
  return <Redirect href={"/account"} />;
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
