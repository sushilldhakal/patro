import { GocharTabs } from "@/components/graha/GocharTabs";

export default function GocharScreen() {
  return <GocharTabs initial="/gochar" />;
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
