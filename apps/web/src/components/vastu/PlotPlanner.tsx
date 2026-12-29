import { getLocalStorageItem, setLocalStorageItem } from "@vedic-patro/ui/browser-storage";
import type { VastuPlannerStorage } from "@vedic-patro/features/vastu";
import { PlotPlanner as Shared, HouseRequirementsForm } from "@vedic-patro/ui/kit/jyotish";
import { OwnerCompatibility } from "./OwnerCompatibility";

const STORAGE: VastuPlannerStorage = { read: getLocalStorageItem, write: setLocalStorageItem };

export function PlotPlanner() {
  return (
    <Shared
      storage={STORAGE}
      renderOwner={() => <OwnerCompatibility />}
      renderRequirements={(args) => <HouseRequirementsForm {...args} />}
    />
  );
}

