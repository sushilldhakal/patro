import { PrivacyDocument } from "@/components/legal/LegalDocument";
import { StandaloneChrome } from "@/components/StandaloneChrome";

export default function PrivacyScreen() {
  return (
    <StandaloneChrome>
      <PrivacyDocument />
    </StandaloneChrome>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
