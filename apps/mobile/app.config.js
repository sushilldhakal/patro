/**
 * Dynamic Expo config.
 *
 * Everything static lives in app.json; this wrapper only derives the native
 * OAuth URL schemes that social sign-in needs, so adding a Google client ID is
 * the *only* step required to turn native Google sign-in on:
 *
 *   extra.googleIosClientId = "1234-abc.apps.googleusercontent.com"
 *     → iOS URL scheme "com.googleusercontent.apps.1234-abc" (added below)
 *
 * The Facebook scheme (fb<appId>) is already in app.json since the app id is
 * public. See docs/social-sign-in.md for the full setup.
 *
 * It also switches on Meta App Events once extra.facebookClientToken is set
 * (see the end of this file).
 */

/** `1234-abc.apps.googleusercontent.com` → `com.googleusercontent.apps.1234-abc`. */
function reversedGoogleClientScheme(clientId) {
  if (!clientId) return undefined;
  const suffix = ".apps.googleusercontent.com";
  if (!clientId.endsWith(suffix)) return undefined;
  return `com.googleusercontent.apps.${clientId.slice(0, -suffix.length)}`;
}

/** Expo hands in app.json's `expo` block as `config`. */
module.exports = ({ config }) => {
  // Deep clone so repeated config evaluation never accumulates schemes; the spread keeps Expo's own marker keys.
  const expo = { ...config, ...JSON.parse(JSON.stringify(config)) };
  const extra = expo.extra ?? {};

  const reversed =
    reversedGoogleClientScheme(extra.googleIosClientId) ||
    (extra.googleIosReversedClientId || undefined);

  if (reversed) {
    expo.ios = expo.ios ?? {};
    expo.ios.infoPlist = expo.ios.infoPlist ?? {};
    const urlTypes = expo.ios.infoPlist.CFBundleURLTypes ?? [];
    const already = urlTypes.some((t) => (t.CFBundleURLSchemes ?? []).includes(reversed));
    if (!already) urlTypes.push({ CFBundleURLSchemes: [reversed] });
    expo.ios.infoPlist.CFBundleURLTypes = urlTypes;
    expo.extra = { ...extra, googleIosReversedClientId: reversed };
  }

  // Local testing: point the app at another API (a laptop server) without touching app.json, e.g.
  // EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8090 npx expo start. Release builds never set it.
  const apiOverride = (process.env.EXPO_PUBLIC_API_BASE_URL || "").trim();
  if (apiOverride) expo.extra = { ...(expo.extra ?? {}), apiBaseUrl: apiOverride };

  // Meta App Events (plugins/with-meta-app-events.js). The client token is public (it ships in
  // every build) but the SDK refuses to start without it, so the SDK is configured only once
  // extra.facebookClientToken is filled in; until then a build behaves exactly as before.
  const metaExtra = expo.extra ?? {};
  if (metaExtra.facebookAppId && metaExtra.facebookClientToken) {
    expo.plugins = [
      ...(expo.plugins ?? []),
      [
        "./plugins/with-meta-app-events.js",
        { appID: metaExtra.facebookAppId, clientToken: metaExtra.facebookClientToken, displayName: expo.name },
      ],
    ];
  }

  // Expo Go dev server (metro.config.js serves .expo-go copies): Expo's sticky resolution would pin
  // Worklets/Reanimated to the app's own copies first. Nothing else is installed twice, so it is safe off.
  if (require("./scripts/expo-go-mode").EXPO_GO) {
    expo.experiments = { ...(expo.experiments ?? {}), autolinkingModuleResolution: false };
  }

  return expo;
};
