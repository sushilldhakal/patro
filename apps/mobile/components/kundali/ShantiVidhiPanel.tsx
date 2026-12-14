import { useRouter } from "expo-router";
import { GrahaPlanetIcon } from "@vedic-patro/ui/kit/panchanga";
import type { GrahaShantiRecommendation } from "@/lib/api";
import { scrollViewIntoView } from "@/lib/page-scroll";
import type { GrahaKey } from "@vedic-patro/domain/jyotish/graha-details";
import { ShantiVidhiPanel as Shared } from "@vedic-patro/ui/kit/jyotish";

export function ShantiVidhiPanel({ grahaShanti, isError }: { grahaShanti?: GrahaShantiRecommendation; isError?: boolean }) {
  const router = useRouter();
  return (
    <Shared
      grahaShanti={grahaShanti}
      isError={isError}
      scrollIntoView={(node) => scrollViewIntoView(node)}
      onOpenYantra={(id) => router.push(`/yantra/${id}`)}
      renderGraha={({ graha, size }) => <GrahaPlanetIcon graha={graha as GrahaKey} size={size} />}
    />
  );
}

