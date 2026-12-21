import { Component, type ReactNode } from "react";
import { useTranslation } from "@vedic-patro/i18n/react";

function Unavailable({ messageKey = "learn.diagrams.scene_unavailable" }: { messageKey?: string }) {
  const { t } = useTranslation();
  return (
    <div className="mt-5 grid min-h-48 place-items-center rounded-2xl border border-[var(--tm-border)] p-6 text-center text-sm text-[var(--tm-ink-faint)]">
      {t(messageKey)}
    </div>
  );
}

/**
 * A 3D lab whose browser cannot open a WebGL context (old phones, iOS after too many contexts or low
 * memory) throws while mounting. Without this the whole page falls to the route error screen; with it
 * only the lab is replaced and the article still reads.
 */
export class SceneBoundary extends Component<{ children: ReactNode; messageKey?: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Unavailable messageKey={this.props.messageKey} /> : this.props.children;
  }
}
