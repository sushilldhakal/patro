import { getRouteApi } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { HubPanel } from "@/components/navigation/HubSections";
import { HUBS, isHubId } from "@/lib/nav-hubs";
import { useRouteLoading } from "@/lib/route-loading";

const route = getRouteApi("/hub/$id");

/** One page category on its own (the app's hub screen). */
export function Hub() {
  const { id } = route.useParams();
  useRouteLoading(false);
  const hub = HUBS.find((h) => h.id === (isHubId(id) ? id : "panchanga"))!;
  return (
    <PageShell>
      <HubPanel hub={hub} />
    </PageShell>
  );
}

export default Hub;
