import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { File } from "expo-file-system";
import { FAMILY_FILE_MAX_BYTES, type PickedFile } from "@vedic-patro/features/banshabali";

type Picked = { canceled: boolean; assets: { uri: string; fileName?: string | null }[] | null };
type PhotoLibrary = { launchImageLibraryAsync: (options: { mediaTypes: string[]; quality: number; exif: boolean }) => Promise<Picked> };

/**
 * The phone's photo library, in builds that carry expo-image-picker (Expo Go does; a store build does
 * once the package is added). Called without the package, which fails to load where the module is
 * missing. `quality` below 1 has the phone write a JPEG.
 */
const photos = Platform.OS === "web" ? null : requireOptionalNativeModule<PhotoLibrary>("ExponentImagePicker");

/** The file's bytes, unless it is over the server's limit: then it is never read into memory. */
async function read(uri: string, name: string): Promise<PickedFile> {
  const file = new File(uri);
  if (file.size > FAMILY_FILE_MAX_BYTES) return { body: "", name, tooBig: true };
  return { body: await file.bytes(), name };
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
