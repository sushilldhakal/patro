/**
 * Android app shortcuts (long-press the app icon): set today's Panchanga wallpaper, or open its
 * settings. Each opens a vedicpatro:// link that app/wallpaper.tsx handles.
 */
const fs = require("fs");
const path = require("path");
const { withAndroidManifest, withDangerousMod } = require("expo/config-plugins");

const SHORTCUTS = [
  { id: "set_wallpaper", url: "vedicpatro://wallpaper?set=1", en: "Set today's wallpaper", ne: "आजको वालपेपर राख्नुहोस्" },
  { id: "wallpaper_settings", url: "vedicpatro://wallpaper", en: "Wallpaper settings", ne: "वालपेपर सेटिङ" },
];

const strings = (lang) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${SHORTCUTS.map((s) => `  <string name="shortcut_${s.id}">${s[lang].replace(/'/g, "\\'")}</string>`).join("\n")}\n</resources>\n`;

module.exports = function withAndroidShortcuts(config) {
  const pkg = config.android?.package;
  config = withDangerousMod(config, [
    "android",
    (cfg) => {
      const res = path.join(cfg.modRequest.platformProjectRoot, "app/src/main/res");
      fs.mkdirSync(path.join(res, "xml"), { recursive: true });
      fs.writeFileSync(
        path.join(res, "xml/shortcuts.xml"),
        `<?xml version="1.0" encoding="utf-8"?>\n<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">\n${SHORTCUTS.map(
          (s) =>
            `  <shortcut android:shortcutId="${s.id}" android:enabled="true" android:icon="@mipmap/ic_launcher" android:shortcutShortLabel="@string/shortcut_${s.id}">\n    <intent android:action="android.intent.action.VIEW" android:data="${s.url}" android:targetPackage="${pkg}" android:targetClass="${pkg}.MainActivity" />\n  </shortcut>`,
        ).join("\n")}\n</shortcuts>\n`,
      );
      for (const [dir, lang] of [["values", "en"], ["values-ne", "ne"]]) {
        fs.mkdirSync(path.join(res, dir), { recursive: true });
        fs.writeFileSync(path.join(res, dir, "shortcuts_strings.xml"), strings(lang));
      }
      return cfg;
    },
  ]);
  return withAndroidManifest(config, (cfg) => {
    const activity = cfg.modResults.manifest.application?.[0]?.activity?.find((a) => a.$["android:name"] === ".MainActivity");
    if (activity) {
      const meta = (activity["meta-data"] ??= []);
      if (!meta.some((m) => m.$["android:name"] === "android.app.shortcuts")) {
        meta.push({ $: { "android:name": "android.app.shortcuts", "android:resource": "@xml/shortcuts" } });
      }
    }
    return cfg;
  });
};
