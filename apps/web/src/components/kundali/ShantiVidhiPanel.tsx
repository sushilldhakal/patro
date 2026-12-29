import { useNavigate } from "@tanstack/react-router";
import { GrahaPlanetIcon } from "@vedic-patro/ui/kit/panchanga";
import type { GrahaShantiRecommendation } from "@/lib/api";
import type { GrahaKey } from "@vedic-patro/domain/jyotish/graha-details";
import { ShantiVidhiPanel as Shared } from "@vedic-patro/ui/kit/jyotish";

export function ShantiVidhiPanel({ grahaShanti, isError }: { grahaShanti?: GrahaShantiRecommendation; isError?: boolean }) {
  const navigate = useNavigate();
  return (
    <Shared
      grahaShanti={grahaShanti}
      isError={isError}
      onOpenYantra={(id) => navigate({ to: "/yantra/$id", params: { id } })}
      renderGraha={({ graha, size }) => <GrahaPlanetIcon graha={graha as GrahaKey} size={size} />}
    />
  );
}

export default ShantiVidhiPanel;
