import { cn } from "@vedic-patro/design-tokens/cn";
import { shellClasses } from "@vedic-patro/design-tokens/classes/shell-classes";
import { useSkyApproximateNotice } from "@vedic-patro/features/sky-notice";
import { Text } from "@vedic-patro/ui";
import type { SkyApproximateNoticeProps } from "../contract";

/** One quiet line while the page's times come from the approximate Drik series (offline, outside the bundled years). */
export function SkyApproximateNotice({ className }: SkyApproximateNoticeProps) {
  const notice = useSkyApproximateNotice();
  if (!notice) return null;
  return <Text className={cn(shellClasses.skyApproximateNotice, className)}>{notice}</Text>;
}
