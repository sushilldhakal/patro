import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { File as ExpoFile } from "expo-file-system";
import type { PickedFile } from "@vedic-patro/features/banshabali";

/** The native file: the typecheck resolves expo-file-system to its web half, which has none of this. */
type NativeFile = { uri: string; name: string; bytes: () => Promise<Uint8Array> };
const File = ExpoFile as unknown as {
  new (uri: string): NativeFile;
  pickFileAsync: (options: { mimeTypes: string[] }) => Promise<{ canceled: true } | { canceled: false; result: NativeFile }>;
};

type Picked = { canceled: boolean; assets: { uri: string; fileName?: string | null }[] | null };
type PhotoLibrary = { launchImageLibraryAsync: (options: { mediaTypes: string[]; quality: number; exif: boolean }) => Promise<Picked> };

/**
 * The phone's photo library, in builds that carry expo-image-picker (Expo Go does; a store build does
 * once the package is added). Called without the package, which fails to load where the module is
 * missing. `quality` below 1 has the phone write a JPEG.
 */
const photos = Platform.OS === "web" ? null : requireOptionalNativeModule<PhotoLibrary>("ExponentImagePicker");

async function read(uri: string, name: string): Promise<PickedFile> {
  return { body: (await new File(uri).bytes()) as unknown as BodyInit, name };
}

/** A photo or a document for a family tree; null when nothing was chosen. */
export async function pickFamilyFile(what: "photo" | "document"): Promise<PickedFile | null> {
  if (what === "photo" && photos) {
    const picked = await photos.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, exif: false });
    const asset = picked.canceled ? null : picked.assets?.[0];
    return asset ? read(asset.uri, asset.fileName ?? "photo.jpg") : null;
  }
  const picked = await File.pickFileAsync({ mimeTypes: what === "photo" ? ["image/jpeg", "image/png"] : ["application/pdf", "image/jpeg", "image/png"] });
  if (picked.canceled) return null;
  return read(picked.result.uri, picked.result.name);
}
