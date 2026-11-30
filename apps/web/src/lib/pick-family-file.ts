import type { PickedFile } from "@vedic-patro/features/banshabali";

/** The longest side a photo is sent at: enough to print, far below the upload limit. */
const LONGEST = 2400;

function choose(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

/** Redraws a photo as a JPEG of a sensible size (a phone's HEIC too, where the browser reads it). */
async function asJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), "image/jpeg", 0.86));
}

/** A photo or a document for a family tree; null when nothing was chosen. */
export async function pickFamilyFile(what: "photo" | "document"): Promise<PickedFile | null> {
  const file = await choose(what === "photo" ? "image/*" : "application/pdf,image/*");
  if (!file) return null;
  if (!file.type.startsWith("image/")) return { body: file, name: file.name };
  // One the browser cannot read is sent as it is, and the server says what it takes.
  return { body: await asJpeg(file).catch(() => file), name: file.name };
}
