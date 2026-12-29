/**
 * A Lucide icon module, `lucide-react/dist/esm/icons/<name>.mjs`:
 * the component and its raw node list. Lucide's own types leave out `__iconNode`, which the icon
 * renderers draw from, so tsconfig `paths` points those imports here.
 * lucide-react is pinned to 1.17.0 in both apps: later releases export `__iconData` instead and the icons draw nothing.
 */
import type { LucideIcon } from "lucide-react";

declare const icon: LucideIcon;
export default icon;
export declare const __iconNode: ReadonlyArray<readonly [string, Record<string, string | number>]>;
