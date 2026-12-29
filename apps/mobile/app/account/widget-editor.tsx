import { useLocalSearchParams } from "expo-router";
import { AppShell } from "@/components/AppShell";
import { WidgetEditor } from "@/components/account/WidgetEditor";
import { FACE_KINDS, FACE_SIZES, type FaceKind, type FaceSize } from "@/components/account/WidgetFaces";
import { FACE_TITLE } from "@/components/account/WidgetStudio";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { useLocale } from "@/lib/i18n";

/** Widget Studio → a widget at a size (`?kind=today&size=medium`): its editor. */
export default function WidgetEditorScreen() {
  const { t } = useLocale();
  const params = useLocalSearchParams<{ kind?: string; size?: string }>();
  const kind: FaceKind = FACE_KINDS.find((k) => k === params.kind) ?? "today";
  const size: FaceSize = (FACE_SIZES[kind] as readonly FaceSize[]).find((s) => s === params.size) ?? FACE_SIZES[kind][0];
  return (
    <AppShell title={t(FACE_TITLE[kind])} showHeader={false}>
      <PageBackBar title={t(FACE_TITLE[kind])} fallback="/account/widget-studio" />
      <WidgetEditor kind={kind} size={size} />
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
