import type { PanchangaCardProps } from "./panchanga-card-props";

/** Live Activities are iOS only; elsewhere there is nothing to start. */
const PanchangaActivity = {
  start(_props: PanchangaCardProps): null {
    return null;
  },
  getInstances(): never[] {
    return [];
  },
};

export default PanchangaActivity;
