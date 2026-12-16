package expo.modules.patrowallpaper

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream

/**
 * The daily Panchanga wallpaper (Android). The app hands over the widget snapshot of today and
 * tomorrow (`saveDays`); the module draws the wallpaper itself and a WorkManager job redraws it at
 * the next local midnight, so the wallpaper turns over with the app closed.
 */
class PatroWallpaperModule : Module() {
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("PatroWallpaper")

    /** `[{from: ms, props: TodayWidgetProps}, …]`, oldest first. Applies at once when the feature is on. */
    AsyncFunction("saveDays") { daysJson: String ->
      WallpaperStore.saveDays(context, daysJson)
      if (WallpaperStore.settings(context).enabled) WallpaperWorker.applyAndSchedule(context, force = false)
    }

    /** `{enabled, target: "home"|"lock"|"both", design}` as JSON. */
    Function("getSettings") { WallpaperStore.settings(context).toJson() }

    AsyncFunction("setSettings") { json: String ->
      val s = WallpaperSettings.fromJson(json)
      WallpaperStore.saveSettings(context, s)
      if (s.enabled) WallpaperWorker.applyAndSchedule(context, force = true) else WallpaperWorker.cancel(context)
    }

    /** Draws today's wallpaper and sets it now, whatever the settings say about daily updates. */
    AsyncFunction("applyNow") { target: String, design: String ->
      WallpaperRenderer.apply(context, target, design)
    }

    /** A small PNG of today's wallpaper in `design`, for the settings screen. Returns a file:// URI. */
    AsyncFunction("preview") { design: String ->
      val bmp = WallpaperRenderer.render(context, design, 540) ?: return@AsyncFunction null
      val file = File(context.cacheDir, "patro-wallpaper-preview-$design.png")
      FileOutputStream(file).use { bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
      bmp.recycle()
      "file://${file.absolutePath}?t=${System.currentTimeMillis()}"
    }
  }
}
