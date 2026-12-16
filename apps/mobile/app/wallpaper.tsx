import { useEffect, useState } from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { getWallpaperSettings, wallpaperModule } from "@/lib/wallpaper/daily-wallpaper";

/**
 * vedicpatro://wallpaper — the Android app shortcuts. `?set=1` sets today's wallpaper with the saved
 * design first; both land on the wallpaper settings (Preferences → Appearance).
 */
export default function WallpaperLink() {
  const { set } = useLocalSearchParams<{ set?: string }>();
  const [done, setDone] = useState(set !== "1");
  useEffect(() => {
    if (done) return;
    const m = wallpaperModule();
    const s = getWallpaperSettings();
    void (m ? m.applyNow(s.target, s.design).catch(() => false) : Promise.resolve(false)).finally(() => setDone(true));
  }, [done]);
  return done ? <Redirect href={"/account/preferences?tab=appearance"} /> : null;
}
