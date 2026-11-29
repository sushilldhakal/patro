import { withDuoRailInset } from "@/components/navigation/DuoSceneInset";
import { HubScreen } from "@/components/navigation/HubScreen";

function PanchangaHub() {
  return <HubScreen id="panchanga" />;
}

export default withDuoRailInset(PanchangaHub);
