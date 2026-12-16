package expo.modules.patrowallpaper

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class WallpaperSettings(val enabled: Boolean, val target: String, val design: String) {
  fun toJson(): String = JSONObject().put("enabled", enabled).put("target", target).put("design", design).toString()

  companion object {
    val TARGETS = setOf("home", "lock", "both")
    val DESIGNS = setOf("paper", "dawn", "night")

    fun fromJson(json: String): WallpaperSettings {
      val o = JSONObject(json)
      val target = o.optString("target", "both").takeIf { it in TARGETS } ?: "both"
      val design = o.optString("design", "paper").takeIf { it in DESIGNS } ?: "paper"
      return WallpaperSettings(o.optBoolean("enabled", false), target, design)
    }
  }
}

/** Settings and the last snapshot of days, in the app's private SharedPreferences. */
object WallpaperStore {
  private const val PREFS = "patro_wallpaper"

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun settings(context: Context): WallpaperSettings =
    prefs(context).getString("settings", null)?.let { runCatching { WallpaperSettings.fromJson(it) }.getOrNull() }
      ?: WallpaperSettings(false, "both", "paper")

  fun saveSettings(context: Context, s: WallpaperSettings) = prefs(context).edit().putString("settings", s.toJson()).apply()

  fun saveDays(context: Context, json: String) {
    JSONArray(json) // refuse what is not a list of days before it replaces a good snapshot
    prefs(context).edit().putString("days", json).apply()
  }

  /** The props of the day that holds `now`: the latest entry that has begun. */
  fun dayAt(context: Context, now: Long): JSONObject? {
    val days = prefs(context).getString("days", null)?.let { runCatching { JSONArray(it) }.getOrNull() } ?: return null
    var best: JSONObject? = null
    for (i in 0 until days.length()) {
      val d = days.optJSONObject(i) ?: continue
      if (d.optLong("from") <= now) best = d.optJSONObject("props")
    }
    return best ?: days.optJSONObject(0)?.optJSONObject("props")
  }

  /** When the next stored day begins, or null when the snapshot has no day after now. */
  fun nextChange(context: Context, now: Long): Long? {
    val days = prefs(context).getString("days", null)?.let { runCatching { JSONArray(it) }.getOrNull() } ?: return null
    return (0 until days.length()).mapNotNull { days.optJSONObject(it)?.optLong("from") }.filter { it > now }.minOrNull()
  }

  /** The day that was last set as wallpaper, so a run with nothing new sets nothing. */
  fun lastApplied(context: Context): String? = prefs(context).getString("applied", null)

  fun markApplied(context: Context, key: String) = prefs(context).edit().putString("applied", key).apply()
}
