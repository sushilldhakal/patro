package expo.modules.patrowallpaper

import android.content.Context
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.Calendar
import java.util.concurrent.TimeUnit

/** Sets the wallpaper for the day that has begun, then books itself for the next day's start. */
class WallpaperWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
  override fun doWork(): Result {
    if (!WallpaperStore.settings(applicationContext).enabled) return Result.success()
    return try {
      applyAndSchedule(applicationContext, force = false)
      Result.success()
    } catch (e: Exception) {
      Result.retry()
    }
  }

  companion object {
    private const val WORK = "patro-daily-wallpaper"

    /** force: set it even when this day's picture is already up (a new design or target). */
    fun applyAndSchedule(context: Context, force: Boolean) {
      val s = WallpaperStore.settings(context)
      val now = System.currentTimeMillis()
      val props = WallpaperStore.dayAt(context, now)
      // Not the snapshot's version: it bumps on every refresh, and resetting the same picture makes launchers flicker.
      val key = props?.let { p -> listOf("day", "month", "year", "tithiFull", "sunrise", "festival").joinToString("|") { p.optString(it) } + "|${s.design}|${s.target}" }
      if (props != null && (force || key != WallpaperStore.lastApplied(context))) {
        if (WallpaperRenderer.apply(context, s.target, s.design)) WallpaperStore.markApplied(context, key!!)
      }
      schedule(context, WallpaperStore.nextChange(context, now) ?: nextMidnight(now))
    }

    // A minute past the turn of the day, so the clock has surely moved on.
    private fun schedule(context: Context, at: Long) {
      val delay = (at - System.currentTimeMillis()).coerceAtLeast(0) + 60_000
      val request = OneTimeWorkRequestBuilder<WallpaperWorker>().setInitialDelay(delay, TimeUnit.MILLISECONDS).build()
      WorkManager.getInstance(context).enqueueUniqueWork(WORK, ExistingWorkPolicy.REPLACE, request)
    }

    fun cancel(context: Context) {
      WorkManager.getInstance(context).cancelUniqueWork(WORK)
    }

    private fun nextMidnight(now: Long): Long = Calendar.getInstance().apply {
      timeInMillis = now
      add(Calendar.DAY_OF_YEAR, 1)
      set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
    }.timeInMillis
  }
}
