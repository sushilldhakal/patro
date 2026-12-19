import { EclipseYearView } from "@/components/graha/EclipseYearView";

export default function ChandraGrahanScreen() {
  return <EclipseYearView kind="lunar" />;
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
