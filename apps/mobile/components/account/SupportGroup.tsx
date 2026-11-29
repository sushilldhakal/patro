import { Linking, Platform, Share } from "react-native";
import { ListGroup, ListRow } from "@/components/account/AccountList";
import { useLocale } from "@/lib/i18n";
import { APP_VERSION, feedbackMailto, reviewUrl, storeListingUrl } from "@/lib/store-links";

/** Rate, send feedback, share: the same three rows on the profile page and in the side menu. */
export function SupportGroup({ title }: { title?: string }) {
  const { t } = useLocale();
  return (
    <ListGroup title={title}>
      <ListRow icon="star" tint="amber" title={t("ui.more.rate_vedic_patro")} onPress={() => void Linking.openURL(reviewUrl(Platform.OS)).catch(() => {})} />
      <ListRow
        icon="heart"
        tint="pink"
        title={t("ui.more.send_feedback")}
        onPress={() => void Linking.openURL(feedbackMailto(`Vedic Patro ${APP_VERSION} feedback`)).catch(() => {})}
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
  );
}
