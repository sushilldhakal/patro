package expo.modules.patrowallpaper

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Build
import android.text.TextPaint
import android.text.TextUtils
import android.util.DisplayMetrics
import android.view.WindowManager
import org.json.JSONObject

/**
 * Draws the day's Panchanga as a phone wallpaper: the top third stays clear for the lock-screen
 * clock, then the BS date, the tithi, the limbs, sunrise and sunset, and the day's शुभ / अशुभ
 * windows. All text comes ready-made (language and digits) from the app's widget snapshot.
 */
object WallpaperRenderer {
  private class Look(val top: Int, val bottom: Int, val ink: Int, val muted: Int, val accent: Int, val shubh: Int, val ashubh: Int)

  private fun c(hex: String) = android.graphics.Color.parseColor(hex)

  private fun look(design: String) = when (design) {
    "dawn" -> Look(c("#5B1A18"), c("#9A3D1C"), c("#FFF6EC"), c("#F1D3BD"), c("#FFD27A"), c("#B5EBAE"), c("#FFC2AE"))
    "night" -> Look(c("#0B1026"), c("#1B2350"), c("#F3EFE8"), c("#AEB5D3"), c("#F2C14E"), c("#86D493"), c("#EFA286"))
    else -> Look(c("#FBF8F2"), c("#EFE8DB"), c("#1F1D1A"), c("#6E675D"), c("#0E5C5E"), c("#2E7D32"), c("#9C4426"))
  }

  private fun screenSize(context: Context): Pair<Int, Int> {
    val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    val (w, h) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      wm.maximumWindowMetrics.bounds.let { it.width() to it.height() }
    } else {
      DisplayMetrics().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealMetrics(it) }.let { it.widthPixels to it.heightPixels }
    }
    return minOf(w, h) to maxOf(w, h) // always portrait
  }

  /** Sets today's wallpaper. False when there is no snapshot yet or the system refused. */
  fun apply(context: Context, target: String, design: String): Boolean {
    val (w, h) = screenSize(context)
    val bmp = render(context, design, w, h) ?: return false
    return try {
      val flags = when (target) {
        "home" -> WallpaperManager.FLAG_SYSTEM
        "lock" -> WallpaperManager.FLAG_LOCK
        else -> WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK
      }
      WallpaperManager.getInstance(context).setBitmap(bmp, null, true, flags)
      true
    } catch (e: Exception) {
      false
    } finally {
      bmp.recycle()
    }
  }

  /** A picture of `width` px in the screen's proportions (for previews). */
  fun render(context: Context, design: String, width: Int): Bitmap? {
    val (w, h) = screenSize(context)
    return render(context, design, width, (width.toLong() * h / w).toInt())
  }

  fun render(context: Context, design: String, w: Int, h: Int): Bitmap? {
    val props = WallpaperStore.dayAt(context, System.currentTimeMillis()) ?: return null
    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    val lk = look(design)
    canvas.drawRect(0f, 0f, w.toFloat(), h.toFloat(), Paint().apply {
      shader = LinearGradient(0f, 0f, 0f, h.toFloat(), lk.top, lk.bottom, Shader.TileMode.CLAMP)
    })
    // Lay out once to measure, then scale so the block fits between the clock and the dock.
    val top = h * 0.36f
    val room = h * 0.90f - top
    val needed = layout(null, props, lk, w, 0f, 1f)
    val scale = minOf(1f, room / needed)
    layout(canvas, props, lk, w, top + (room - needed * scale) * 0.25f, scale)
    return bmp
  }

  /** Draws (canvas != null) or only measures the block. Returns its height. */
  private fun layout(canvas: Canvas?, p: JSONObject, lk: Look, w: Int, y0: Float, scale: Float): Float {
    val u = w / 100f * scale
    val x = w * 0.08f
    val right = w * 0.92f
    val width = right - x
    var y = y0
    val bold = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)

    fun paint(size: Float, color: Int, b: Boolean = false, align: Paint.Align = Paint.Align.LEFT) = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      textSize = size; this.color = color; typeface = if (b) bold else Typeface.DEFAULT; textAlign = align
    }

    // One line, shrunk to 70% and then cut, so it never runs past `maxW`.
    fun text(s: String, tx: Float, baseline: Float, maxW: Float, pt: TextPaint) {
      if (canvas == null || s.isEmpty()) return
      val full = pt.textSize
      while (pt.measureText(s) > maxW && pt.textSize > full * 0.7f) pt.textSize *= 0.95f
      canvas.drawText(TextUtils.ellipsize(s, pt, maxW, TextUtils.TruncateAt.END).toString(), tx, baseline, pt)
      pt.textSize = full
    }

    // Weekday and the AD date
    val head = listOf(p.optString("weekday"), p.optString("adDate")).filter { it.isNotEmpty() }.joinToString("  ·  ")
    y += 5f * u
    text(head, x, y, width, paint(4.2f * u, lk.muted))

    // The BS day, big, with the month and year beside it
    val dayP = paint(24f * u, lk.accent, true)
    y += 24f * u
    val day = p.optString("day")
    text(day, x, y, width * 0.5f, dayP)
    val dayW = minOf(dayP.measureText(day), width * 0.5f) + 4f * u
    text(listOf(p.optString("month"), p.optString("year")).joinToString(" ").trim(), x + dayW, y - 8f * u, width - dayW, paint(7f * u, lk.ink, true))
    text(p.optString("ritu"), x + dayW, y - 1f * u, width - dayW, paint(4.2f * u, lk.muted))

    // A thin rule
    y += 5f * u
    canvas?.drawRect(x, y, x + 12f * u, y + 0.6f * u, Paint().apply { color = lk.accent })

    // The tithi and when it ends
    y += 8f * u
    text(p.optString("tithiFull").ifEmpty { p.optString("tithi") }, x, y, width, paint(6.2f * u, lk.ink, true))
    if (p.optString("tithiUntil").isNotEmpty()) {
      y += 5.6f * u
      text(p.optString("tithiUntil"), x, y, width, paint(4.2f * u, lk.muted))
    }

    // नक्षत्र, योग, करण, राशि
    y += 3f * u
    val angas = p.optJSONArray("angas")
    for (i in 0 until minOf(angas?.length() ?: 0, 5)) {
      val a = angas!!.optJSONObject(i) ?: continue
      y += 7.2f * u
      text(a.optString("label"), x, y, 24f * u, paint(4.2f * u, lk.muted))
      text(a.optString("value"), x + 25f * u, y, width - 25f * u - 26f * u, paint(4.8f * u, lk.ink, true))
      text(a.optString("until"), right, y, 25f * u, paint(4.2f * u, lk.muted, align = Paint.Align.RIGHT))
    }

    // Sunrise and sunset
    val labels = p.optJSONObject("labels")
    val sun = listOf(
      labels?.optString("sunrise").orEmpty() to p.optString("sunrise"),
      labels?.optString("sunset").orEmpty() to p.optString("sunset"),
    ).filter { it.second.isNotEmpty() }
    if (sun.isNotEmpty()) {
      y += 9f * u
      sun.forEachIndexed { i, (label, time) ->
        val sx = x + i * width / 2
        text(label, sx, y, 22f * u, paint(4.2f * u, lk.muted))
        text(time, sx + 23f * u, y, width / 2 - 24f * u, paint(4.8f * u, lk.ink, true))
      }
    }

    // The day's शुभ and अशुभ windows
    val items = p.optJSONArray("days")?.optJSONObject(0)?.optJSONArray("items")
    val windows = (0 until (items?.length() ?: 0)).mapNotNull { items!!.optJSONObject(it) }
      .filter { it.optString("kind") == "shubh" || it.optString("kind") == "ashubh" }.take(3)
    if (windows.isNotEmpty()) y += 3f * u
    for (wi in windows) {
      y += 6.6f * u
      val good = wi.optString("kind") == "shubh"
      canvas?.drawCircle(x + 1.2f * u, y - 1.5f * u, 1.2f * u, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = if (good) lk.shubh else lk.ashubh })
      text(wi.optString("time"), x + 4f * u, y, 30f * u, paint(4.2f * u, lk.muted))
      text(wi.optString("title"), x + 35f * u, y, width - 35f * u, paint(4.4f * u, if (good) lk.shubh else lk.ashubh, true))
    }

    // The next festival
    val festival = listOf(p.optString("festival"), p.optString("festivalWhen")).filter { it.isNotEmpty() }.joinToString("  ·  ")
    if (festival.isNotEmpty()) {
      y += 9f * u
      text(festival, x, y, width, paint(4.6f * u, lk.accent, true))
    }
    return y + 2f * u - y0
  }
}
