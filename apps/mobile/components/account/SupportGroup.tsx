import { useState, type ReactNode } from "react";
import { Platform, Share } from "react-native";
import { ListGroup, ListRow } from "@/components/account/AccountList";
import { useLocale } from "@/lib/i18n";
import { FeedbackSheet } from "@/components/account/FeedbackSheet";
import { rateInApp } from "@/lib/review/review-prompt";
import { storeListingUrl } from "@/lib/store-links";

/** Rate (the system rating sheet), send feedback (our own dialog), share: the same rows on the settings page and in the side menu. */
export function SupportGroup({ title, children }: { title?: string; children?: ReactNode }) {
  const { t } = useLocale();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  return (
    <>
    <ListGroup title={title}>
      {children}
      <ListRow icon="star" tint="amber" title={t("ui.more.rate_vedic_patro")} onPress={() => void rateInApp()} />
      <ListRow
        icon="heart"
        tint="pink"
        title={t("ui.more.send_feedback")}
        onPress={() => setFeedbackOpen(true)}
      />
      <ListRow
        icon="share"
        tint="blue"
        title={t("ui.more.share_the_app")}
        onPress={() =>
          void Share.share({
            message: t("ui.more.vedic_patro_nepali_calendar_panchanga_os", { OS: storeListingUrl(Platform.OS) }),
          }).catch(() => {})
        }
      />
    </ListGroup>
    <FeedbackSheet open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
}
