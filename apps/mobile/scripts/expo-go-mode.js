const fs = require("fs");
const path = require("path");

/**
 * True for `expo start` aimed at Expo Go (scripts/expo-go-deps.mjs): never `expo export`, builds or
 * `eas update`, nor `--dev-client` / EXPO_GO=0 (dev builds carry the app's own Worklets 0.14).
 * Read by metro.config.js and app.config.js.
 */
const EXPO_GO_DIR = path.resolve(__dirname, "../.expo-go/node_modules");
const EXPO_GO =
  process.argv.includes("start") &&
  !process.argv.includes("--dev-client") &&
  process.env.EXPO_GO !== "0" &&
  fs.existsSync(path.join(EXPO_GO_DIR, "react-native-worklets"));

module.exports = { EXPO_GO, EXPO_GO_DIR };
