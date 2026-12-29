#!/usr/bin/env node
/**
 * Sentry PATRO-1D: "IllegalStateException: Invalid PlayerInfo update, old index: 24 (count=25), new
 * index = 25", a fatal crash on Android while verses play in the background. Media3's own
 * notification controller (a MediaController inside the app) merges a session update whose index
 * is past its copy of the playlist and fails a checkState (androidx/media#3239, open through
 * Media3 1.11.1). The verse queue grows while it plays, which is what triggers it.
 *
 * The workaround from that issue: don't give the notification controller COMMAND_GET_TIMELINE, so
 * it never merges the playlist and the check never runs (Media3 1.9.1 MediaUtils.mergePlayerInfo
 * checks only with that command). expo-audio draws its own notification from the session and
 * overrides onUpdateNotification, so Media3's timeline-gated shouldShowNotification never runs;
 * the foreground check reads play state, not the timeline. The lock screen and Bluetooth read the
 * platform session, which this doesn't touch.
 *
 * Native code: reaches phones with the next store build. npm ci wipes node_modules, so postinstall
 * applies it. expo-audio also ships a prebuilt .aar, which ignores this source: package.json's
 * expo.autolinking.android.buildFromSource must list "expo-audio" (1.2.4 shipped without the guard).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rel = "expo-audio/android/src/main/java/expo/modules/audio/service/AudioMediaSessionCallback.kt";
const MARK = "Sentry PATRO-1D";

const anchor = "        .build()\n\n      val availableSessionCommands";
const patched = `        .apply {
          // ${MARK}: the notification controller crashes merging a growing playlist (androidx/media#3239).
          if (session.isMediaNotificationController(controller)) remove(Player.COMMAND_GET_TIMELINE)
        }
${anchor}`;

let found = false;
for (const file of [join(root, "node_modules", rel), join(root, "../../node_modules", rel)]) {
  if (!existsSync(file)) continue;
  found = true;
  const source = readFileSync(file, "utf8");
  if (source.includes(MARK)) continue;
  if (source.split(anchor).length !== 2) {
    console.warn(`patch-expo-audio-session: ${rel} changed shape; PATRO-1D guard not applied`);
    continue;
  }
  writeFileSync(file, source.replace(anchor, patched));
}
if (!found) console.warn("patch-expo-audio-session: expo-audio not installed; nothing patched");
