import { withDuoRailInset } from "@/components/navigation/DuoSceneInset";
import { HubScreen } from "@/components/navigation/HubScreen";

function ToolsHub() {
  return <HubScreen id="tools" />;
}

export default withDuoRailInset(ToolsHub);
