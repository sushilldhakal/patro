/**
 * A Lucide icon module, `lucide-react/dist/esm/icons/<name>.mjs`:
 * its raw node list, which `@vedic-patro/ui`'s <Icon node={…} /> draws. Lucide's own types leave out
 * `__iconNode`, so tsconfig `paths` points those imports here.
 * lucide-react is pinned to 1.17.0 in both apps: later releases export `__iconData` instead and the icons draw nothing.
 */
export declare const __iconNode: ReadonlyArray<readonly [string, Record<string, string | number>]>;
