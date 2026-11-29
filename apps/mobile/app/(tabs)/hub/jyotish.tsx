import { withDuoRailInset } from "@/components/navigation/DuoSceneInset";
import { HubScreen } from "@/components/navigation/HubScreen";

function JyotishHub() {
  return <HubScreen id="jyotish" />;
}

export default withDuoRailInset(JyotishHub);
