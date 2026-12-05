import { useCalculationSystem, useLocale } from "@/lib/i18n";
import { usePageViewMenu } from "@/lib/page-view-menu";

/** Every kundali page: the calculation system (Drik | Surya Siddhanta) in the header's view menu. */
export function useSystemViewMenu() {
  const { t } = useLocale();
  const { system, setSystem } = useCalculationSystem();
  usePageViewMenu([
    {
      key: "system",
      options: [
        { key: "drik", label: t("calculation_system.drik"), active: system === "drik", onPress: () => setSystem("drik") },
        {
          key: "surya_siddhanta",
          label: t("calculation_system.surya_siddhanta"),
          active: system === "surya_siddhanta",
          onPress: () => setSystem("surya_siddhanta"),
        },
      ],
    },
  ]);
}
