/**
 * Expo Go ships the SDK's own Worklets/Reanimated natives (bundledNativeModules.json), older than the
 * 0.14 / 4.8 the app builds with (Sentry PATRO-N). For `expo start` in Expo Go mode, metro.config.js
 * serves these matching JS copies from .expo-go/ instead; builds and `eas update` never use them.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../.expo-go/node_modules");
const bundled = createRequire(import.meta.url)("expo/bundledNativeModules.json");

for (const name of ["react-native-worklets", "react-native-reanimated"]) {
  const version = bundled[name];
  const dest = path.join(root, name);
  const have = existsSync(path.join(dest, "package.json"))
    ? JSON.parse(readFileSync(path.join(dest, "package.json"), "utf8")).version
    : null;
  if (have === version) continue;
  const tmp = mkdtempSync(path.join(tmpdir(), "expo-go-"));
  const file = execFileSync("npm", ["pack", `${name}@${version}`, "--silent", "--pack-destination", tmp], { encoding: "utf8" }).trim();
  execFileSync("tar", ["-xzf", path.join(tmp, file), "-C", tmp]);
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  renameSync(path.join(tmp, "package"), dest);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`expo-go: ${name}@${version}`);
}
