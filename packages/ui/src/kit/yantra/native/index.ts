import type { YantraKit } from "../contract";
import { YantraDrawing } from "./YantraDrawing";

export type { YantraDrawingProps } from "../contract";
export { YantraDrawing };

export const yantraKit = { YantraDrawing } satisfies YantraKit;
