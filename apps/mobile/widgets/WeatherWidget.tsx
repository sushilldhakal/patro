import type { TodayWidgetProps } from "./today-widget-props";

/** Web and other platforms have no home-screen widget; updates are ignored. */
const WeatherWidget = {
  updateSnapshot(_props: TodayWidgetProps): void {},
  reload(): void {},
};

export default WeatherWidget;
