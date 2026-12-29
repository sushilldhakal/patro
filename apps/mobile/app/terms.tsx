import { TermsDocument } from "@/components/legal/LegalDocument";
import { StandaloneChrome } from "@/components/StandaloneChrome";

export default function TermsScreen() {
  return (
    <StandaloneChrome>
      <TermsDocument />
    </StandaloneChrome>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
